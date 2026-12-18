/**
 * Divyajyot Hastkala — Order + WhatsApp UPI Payment Register V1.2
 * Keeps the original first 11 Orders columns unchanged and appends payment fields.
 * IMPORTANT: Payment is never auto-marked Paid. Admin must verify the bank credit first.
 * Run setupOrderRegister() once, then deploy this project as a Web App.
 */
const SHEET_NAME = 'Orders';
const BASE_HEADERS = [
  'Order ID', 'Order Date', 'Customer Name', 'Mobile', 'Address',
  'City', 'Pincode', 'Product', 'Quantity', 'Order Status', 'Admin Notes'
];
const PAYMENT_HEADERS = [
  'Website Subtotal (Indicative)', 'Shipping Charge', 'Final Amount',
  'Payment Status', 'UPI ID', 'UTR Number', 'Payment Verified At'
];
const ORDER_STATUSES = ['New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = [
  'Awaiting Price Confirmation', 'Awaiting Payment', 'Paid', 'Rejected', 'Refunded'
];
const BUSINESS_UPI_ID = 'laxmivaghela081@oksbi';
const MAX_ORDERS_PER_PHONE_PER_DAY = 3;
const MAX_ORDERS_TOTAL_PER_DAY = 100;

function setupOrderRegister() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Open this script from the target Google Sheet (Extensions > Apps Script).');
  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Orders sheet not found. Keep the sheet tab named Orders.');

  // Protect the existing V1.1 layout: never rewrite the original 11 headers.
  const actualBase = sheet.getRange(1, 1, 1, BASE_HEADERS.length).getDisplayValues()[0];
  if (BASE_HEADERS.some((h, i) => String(actualBase[i] || '').trim() !== h)) {
    throw new Error('The original 11 Orders headers do not match. No sheet data was changed.');
  }
  const existingPayment = sheet.getRange(1, 12, 1, PAYMENT_HEADERS.length).getDisplayValues()[0];
  for (let i = 0; i < existingPayment.length; i++) {
    const current = String(existingPayment[i] || '').trim();
    if (current && current !== PAYMENT_HEADERS[i]) {
      throw new Error('Column ' + (i + 12) + ' already contains a different header. No sheet data was changed.');
    }
  }

  sheet.getRange(1, 12, 1, PAYMENT_HEADERS.length).setValues([PAYMENT_HEADERS]);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, 18)
    .setFontWeight('bold').setBackground('#064A45').setFontColor('#FFFFFF');
  sheet.setColumnWidths(1, 18, 155);
  sheet.setColumnWidth(5, 260);
  sheet.setColumnWidth(8, 300);
  sheet.setColumnWidth(11, 240);
  sheet.setColumnWidth(12, 190);
  sheet.setColumnWidth(15, 210);
  sheet.setColumnWidth(16, 210);
  sheet.setColumnWidth(17, 180);
  sheet.getRange('B:B').setNumberFormat('dd-mmm-yyyy hh:mm');
  sheet.getRange('D:D').setNumberFormat('@');
  sheet.getRange('G:G').setNumberFormat('@');
  sheet.getRange('L:N').setNumberFormat('₹#,##0.00');
  sheet.getRange('Q:Q').setNumberFormat('@');
  sheet.getRange('R:R').setNumberFormat('dd-mmm-yyyy hh:mm');

  const orderRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(ORDER_STATUSES, true).setAllowInvalid(false).build();
  const paymentRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(PAYMENT_STATUSES, true).setAllowInvalid(false).build();
  const rows = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, 10, rows, 1).setDataValidation(orderRule);
  sheet.getRange(2, 15, rows, 1).setDataValidation(paymentRule);

  PropertiesService.getScriptProperties().setProperty('ORDER_SHEET_ID', ss.getId());
  return 'Order + Payment Register V1.2 is ready: ' + ss.getUrl();
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) throw new Error('Empty request');
    if (e.postData.contents.length > 20000) throw new Error('Request is too large');
    const data = JSON.parse(e.postData.contents);
    const required = ['orderId', 'customerName', 'customerPhone', 'city', 'pincode', 'address'];
    required.forEach(k => { if (!String(data[k] || '').trim()) throw new Error('Missing ' + k); });

    const orderId = String(data.orderId).trim();
    const phone = String(data.customerPhone).replace(/\D/g, '');
    const name = String(data.customerName).trim();
    const address = String(data.address).trim();
    const city = String(data.city).trim();
    const pincode = String(data.pincode).trim();
    if (!/^DJC-[A-Z0-9-]{8,40}$/.test(orderId)) throw new Error('Invalid order ID');
    if (!/^[6-9][0-9]{9}$/.test(phone)) throw new Error('Invalid mobile number');
    if (!/^[0-9]{6}$/.test(pincode)) throw new Error('Invalid PIN code');
    if (name.length > 70 || address.length > 240 || city.length > 60) throw new Error('Customer details are too long');

    const products = Array.isArray(data.products) ? data.products : [];
    if (!products.length || products.length > 20) throw new Error('Invalid product list');
    const safeProducts = products.map(p => ({
      name: String((p && p.name) || '').trim().slice(0, 120),
      quantity: Number(p && p.quantity)
    }));
    if (safeProducts.some(p => !p.name || !Number.isInteger(p.quantity) || p.quantity < 1 || p.quantity > 20)) {
      throw new Error('Invalid product name or quantity');
    }

    // This amount is only a browser-provided estimate, not a verified payable amount.
    const rawSubtotal = Number(data.indicativeSubtotal);
    const indicativeSubtotal = Number.isFinite(rawSubtotal) && rawSubtotal > 0 && rawSubtotal <= 10000000
      ? Math.round(rawSubtotal * 100) / 100 : '';

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const props = PropertiesService.getScriptProperties();
      const sheetId = props.getProperty('ORDER_SHEET_ID');
      if (!sheetId) throw new Error('Run setupOrderRegister() first');
      const ss = SpreadsheetApp.openById(sheetId);
      const sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) throw new Error('Orders sheet not found');
      const last = sheet.getLastRow();
      if (last > 1) {
        const existing = sheet.getRange(2, 1, last - 1, 1)
          .createTextFinder(orderId).matchEntireCell(true).findNext();
        if (existing) return json_({ ok: true, duplicate: true, orderId });
      }

      const dayKey = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyyMMdd');
      const phoneKey = 'PHONE_' + dayKey + '_' + phone;
      const totalKey = 'TOTAL_' + dayKey;
      const phoneCount = Number(props.getProperty(phoneKey) || 0);
      const totalCount = Number(props.getProperty(totalKey) || 0);
      if (phoneCount >= MAX_ORDERS_PER_PHONE_PER_DAY) throw new Error('Daily order limit reached for this mobile number. Please contact us on WhatsApp.');
      if (totalCount >= MAX_ORDERS_TOTAL_PER_DAY) throw new Error('Online order limit reached for today. Please contact us on WhatsApp.');

      const totalQty = safeProducts.reduce((n, p) => n + p.quantity, 0);
      const productText = safeProducts.map(p => p.name + ' × ' + p.quantity).join(' | ');
      sheet.appendRow([
        orderId, new Date(), name, phone, address, city, pincode,
        productText, totalQty, 'New', '',
        indicativeSubtotal, '', '', 'Awaiting Price Confirmation', BUSINESS_UPI_ID, '', ''
      ]);
      props.setProperty(phoneKey, String(phoneCount + 1));
      props.setProperty(totalKey, String(totalCount + 1));
    } finally {
      lock.releaseLock();
    }
    return json_({ ok: true, orderId, paymentStatus: 'Awaiting Price Confirmation' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

/**
 * Installable/simple on-edit handler. When an Admin changes Payment Status to Paid,
 * record the verification timestamp. Admin must check actual bank credit first.
 */
function onEdit(e) {
  if (!e || !e.range) return;
  const sheet = e.range.getSheet();
  if (sheet.getName() !== SHEET_NAME || e.range.getRow() < 2 || e.range.getColumn() !== 15) return;
  if (String(e.value || '').trim() !== 'Paid') return;
  const verifiedCell = sheet.getRange(e.range.getRow(), 18);
  if (!verifiedCell.getValue()) verifiedCell.setValue(new Date());
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
