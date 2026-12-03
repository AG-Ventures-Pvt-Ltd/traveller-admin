// Payment receipt, printed through the browser ("Save as PDF"), so no PDF library.
const COMPANY = {
    name: 'MADHURMANI NETWORKS (OPC) PRIVATE LIMITED',
    gstin: '09AAPCM5900M1ZX',
    address: 'Operating Office: Phase II, Udyog Vihar, Sector 20, Gurugram, Haryana 122016',
    contact: '+91 96674 27187 • support@wondrr.in',
};

export interface Receipt {
    bookingId: string;
    status: string;
    travellers: string[];
    numberOfPeople: number;
    tripName?: string;
    startDate?: string;
    endDate?: string;
    tier?: string;
    subtotal: number;
    taxes: { label: string; amount: number }[];
    discounts: { label: string; amount: number }[];
    grandTotal: number;
    payment: {
        date: string;
        amount: number;
        method?: string;
        gateway?: string;
        transactionId?: string;
        orderId?: string;
        refundAmount?: number;
    };
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const inr = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const date = (d?: string | Date) =>
    d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '';

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

// Indian numbering: crore, lakh, thousand, hundred.
const words = (n: number): string => {
    for (const [size, name] of [[10000000, 'Crore'], [100000, 'Lakh'], [1000, 'Thousand'], [100, 'Hundred']] as const) {
        if (n >= size) return `${words(Math.floor(n / size))} ${name} ${words(n % size)}`.trim();
    }
    return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
};

export const amountInWords = (amount: number) => {
    const total = Math.round(amount * 100);
    const paise = total % 100;
    return `Rupees ${words(Math.floor(total / 100)) || 'Zero'}${paise ? ` and ${words(paise)} Paise` : ''} Only`;
};

type Row = [string, unknown, string?];
// Rows with no value are left out.
const rows = (list: Row[]) =>
    list.filter(([, v]) => v !== undefined && v !== null && v !== '')
        .map(([k, v, cls]) => `<tr class="${cls ?? ''}"><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
const card = (title: string, body: string, extra = '') => `<div class="card"><h2>${title}</h2><table>${body}</table>${extra}</div>`;

export const receiptHtml = (r: Receipt, origin: string) => {
    const p = r.payment;
    const balance = Math.max(0, Math.round((r.grandTotal - p.amount) * 100) / 100);
    const dates = [date(r.startDate), date(r.endDate)].filter(Boolean).join(' – ');
    const confirmed = r.status === 'confirmed';

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Receipt-${esc(r.bookingId)}</title>
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font-family:Rubik,sans-serif;color:#121212;background:#FFF9F4;width:210mm;min-height:296mm;display:flex;flex-direction:column}
header{background:#000;color:#fff;padding:22px 48px;display:flex;justify-content:space-between;align-items:center}
.logo{width:190px;height:41px}.co{text-align:right;font-size:12.5px;font-weight:600}.co span{display:block;font-weight:400;font-size:12px;color:#b5b5b5;margin-top:4px}
main{padding:20px 48px 0;flex:1}h1{font-size:24px;margin:0 0 4px}.sub{color:#404040;font-size:13px;margin:0 0 14px}
.pill{display:inline-block;border:1px solid #d6d6d6;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:600;margin-bottom:10px;text-transform:capitalize}
.pill.ok{background:#F0FDF4;color:#00A63E;border-color:#bbf0cd}
.card{background:#fff;border:1px solid #EDEDED;border-radius:16px;padding:13px 22px;margin-bottom:12px;break-inside:avoid}
h2{font-size:11px;letter-spacing:1.4px;text-transform:uppercase;margin:0 0 6px}
table{width:100%;border-collapse:collapse}td{padding:3px 0;font-size:13px;color:#404040;vertical-align:top}td+td{text-align:right;color:#121212;font-weight:500;overflow-wrap:anywhere}
.g td+td{color:#00A63E}
.total{display:flex;justify-content:space-between;background:#171717;color:#fff;border-radius:10px;padding:9px 14px;margin-top:6px;font-weight:700;font-size:16px}
footer{background:#000;color:#b5b5b5;padding:14px 48px 16px;font-size:11.5px;text-align:center;line-height:1.7}footer b{color:#fff;font-size:13px}
</style></head><body>
<header><svg class="logo" viewBox="315 1608 3305 718" role="img" aria-label="Wondrr"><image href="${esc(origin)}/wondrr-logo.png" width="3928" height="3928"/></svg>
<div class="co">${COMPANY.name}<span>GSTIN: ${COMPANY.gstin}</span></div></header>
<main><div class="pill ${confirmed ? 'ok' : ''}">${confirmed ? '✓ Booking Confirmed' : `Booking ${esc(r.status)}`}</div>
<h1>Payment Receipt${confirmed ? ' &amp; Booking Confirmation' : ''}</h1><p class="sub">Date of issue: ${date(new Date())}</p>
${card('Booking Details', rows([
        ['Booking ID', r.bookingId],
        [r.travellers.length > 1 ? 'Travellers' : 'Traveller', r.travellers.join(', ')],
        ['Trip', r.tripName],
        ['Travel Dates', dates],
        ['Room Sharing / Package', r.tier],
        ['No. of Travellers', r.numberOfPeople],
    ]))}
${card('Price Details', rows([
        ['Trip Price', inr(r.subtotal)],
        ...r.taxes.map((t): Row => [t.label, inr(t.amount)]),
        ...r.discounts.map((d): Row => [`Discount (${d.label})`, `− ${inr(d.amount)}`, 'g']),
    ]), `<div class="total"><span>Total Payable</span><span>${inr(r.grandTotal)}</span></div>`)}
${card('Payment Details', rows([
        ['Payment Date', date(p.date)],
        ['Payment Mode', p.method?.replace(/_/g, ' ').toUpperCase()],
        ['Payment Gateway', p.gateway && p.gateway[0].toUpperCase() + p.gateway.slice(1)],
        ['Transaction ID', p.transactionId],
        ['Order ID', p.orderId],
        ['Amount Paid', inr(p.amount)],
        ['Amount Refunded', p.refundAmount ? inr(p.refundAmount) : ''],
        ['Balance Due', inr(balance)],
    ]))}
<p class="sub">Amount paid in words: ${amountInWords(p.amount)}</p></main>
<footer><b>${COMPANY.name}</b><br>${COMPANY.address}<br>${COMPANY.contact}<br>GSTIN: ${COMPANY.gstin}<br>Thank you for booking with us.<br>This is a computer-generated receipt and does not require a signature.</footer>
</body></html>`;
};

export const printReceipt = (receipt: Receipt) => {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
    const pageTitle = document.title;
    frame.onload = async () => {
        const win = frame.contentWindow!;
        await win.document.fonts.ready;
        // Browsers take the suggested PDF file name from the page title.
        document.title = win.document.title;
        win.onafterprint = () => {
            document.title = pageTitle;
            frame.remove();
        };
        win.focus();
        win.print();
    };
    frame.srcdoc = receiptHtml(receipt, window.location.origin);
    document.body.appendChild(frame);
};
