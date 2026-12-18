DIVYAJYOT HASTKALA — WHATSAPP + UPI PAYMENT V1.2

આ ZIPમાં નીચેની ફાઇલો છે:
1) app.js — હાલની GA4 Analytics, Product Master, Cart, Reviews અને Order flow જાળવીને UPI/Payment માહિતી ઉમેરેલી.
2) index.html — હાલનું વેબપેજ અને UPI QR દર્શાવતો સુરક્ષિત Payment note.
3) styles.css — હાલની CSS; તેમાં ફેરફાર જરૂરી નથી.
4) upi-qr.webp — ગ્રાહકે આપેલો મૂળ UPI QR Code.
5) Divyajyot-Order-Payment-V1_2.gs — Google Apps Script Order + Payment Register.

મહત્વપૂર્ણ Payment Flow:
- ગ્રાહક Checkout કરે ત્યારે Order Registerમાં Order Status = New અને Payment Status = Awaiting Price Confirmation રહેશે.
- Website Subtotal માત્ર અંદાજ છે. Final Amountમાં Admin Shipping Charge અને અન્ય જરૂરી ફેરફાર ચકાસીને ભરશે.
- Admin અંતિમ રકમ નક્કી કર્યા પછી Payment Status = Awaiting Payment કરશે અને ગ્રાહકને WhatsApp પર Final Amount + UPI વિગતો મોકલશે.
- ગ્રાહક UTR મોકલશે. Admin બેંક/UPI ખાતામાં ખરેખર જમા થયેલી રકમ ચકાસ્યા પછી જ Payment Status = Paid કરશે.
- Paid સેટ કરતાં Payment Verified At આપમેળે timestamp થશે.
- કોઈ Screenshot, UTR અથવા Browser event પરથી Payment આપમેળે Paid થતું નથી.

DEPLOYMENT — સાવચેતીપૂર્વક:
1) ZIP extract કરો.
2) GitHub repositoryમાં હાલના app.js અને index.htmlના backup લો.
3) ZIPમાંથી app.js, index.html, styles.css ને repositoryના rootમાં મૂકો.
4) upi-qr.webp પણ repositoryના rootમાં જ મૂકો. File name બરાબર upi-qr.webp જ રાખો.
5) Google Sheet > Extensions > Apps Script ખોલો.
6) હાલના V1.1 Order Register codeનો backup લો. નવો Divyajyot-Order-Payment-V1_2.gs code મૂકો.
7) પહેલાં setupOrderRegister() એક જ વાર Run કરો અને permissions આપો. આ હાલની Orders sheetના પ્રથમ 11 columnsને બદલતું નથી; columns 12–18 ઉમેરે છે.
8) Apps Script > Deploy > Manage deployments > Edit (pencil) > Version: New version > Deploy કરો.
9) Existing Web App deployment update કરો જેથી app.jsમાં રહેલો હાલનો /exec URL જ ચાલે. નવો URL મળે તો app.jsમાં ORDER_SHEET_URL બદલવો પડશે.
10) GitHubમાં Commit and Push કરો. પછી live website પર hard refresh (Ctrl+Shift+R) કરીને test કરો.

TESTING:
- પહેલાં નાનો test order કરો.
- Orders sheetમાં નવી row અને Payment Status ચકાસો.
- Payment Status = Awaiting Payment manually કરો.
- Test payment bankમાં ખરેખર આવે તે પહેલાં Paid ન કરો. Test પૂરો થયા પછી test rowને સ્પષ્ટ રીતે Test તરીકે નોંધો અથવા દૂર કરો.

આ વર્ઝન UPI QR/UPI ID આધારિત MANUAL VERIFIED PAYMENT છે. આ Razorpay automatic payment gateway નથી અને ગ્રાહક તરફથી WhatsApp auto-message પણ નથી મોકલતું; Checkout ગ્રાહકના WhatsAppમાં order message ખોલે છે.
