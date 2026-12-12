import { join } from 'node:path';
import PDFDocument from 'pdfkit';

export type SlipLanguage = 'en' | 'hi' | 'gu';

export const SLIP_LANGUAGES: SlipLanguage[] = ['en', 'hi', 'gu'];

export type SalarySlipData = {
  language: SlipLanguage;
  employeeName: string;
  employeeCode: string;
  paymentDate: string;
  year: number;
  month: number;
  paymentMethod: string;
  daysPresent: number;
  daysAbsent: number;
  salary: number;
  overtimeHours: number;
  overtimeAmount: number;
  advance: number;
  /** Total of earlier payments for the same month (before this one). */
  previouslyPaid: number;
  amountPaid: number;
};

type Labels = {
  salary: string;
  salarySlip: string;
  employeeName: string;
  employeeCode: string;
  paymentDate: string;
  monthOfSalary: string;
  paymentMethod: string;
  daysPresent: string;
  daysAbsent: string;
  description: string;
  amount: string;
  earnings: string;
  deductions: string;
  totalEarnings: string;
  overtime: (hours: number) => string;
  advance: string;
  netPayable: string;
  previouslyPaid: string;
  amountPaid: string;
  employerSign: string;
  employeeSign: string;
  footer: string;
  methods: Record<string, string>;
};

const LABELS: Record<SlipLanguage, Labels> = {
  en: {
    salary: 'Salary',
    salarySlip: 'Salary Slip',
    employeeName: 'Employee Name',
    employeeCode: 'Employee Code',
    paymentDate: 'Payment Date',
    monthOfSalary: 'Month of Salary',
    paymentMethod: 'Payment Method',
    daysPresent: 'Days Present',
    daysAbsent: 'Days Absent',
    description: 'Description',
    amount: 'Amount',
    earnings: 'Earnings',
    deductions: 'Deductions',
    totalEarnings: 'Total Earnings',
    overtime: (h) => `Overtime (${h} hours)`,
    advance: 'Advance',
    netPayable: 'Net Payable',
    previouslyPaid: 'Previously Paid',
    amountPaid: 'Amount Paid',
    employerSign: 'Employer Signature',
    employeeSign: 'Employee Signature',
    footer: 'This is a computer generated salary slip.',
    methods: {
      CASH: 'Cash',
      BANK_TRANSFER: 'Bank Transfer',
      UPI: 'UPI',
      CHEQUE: 'Cheque',
    },
  },
  hi: {
    salary: 'वेतन',
    salarySlip: 'वेतन पर्ची',
    employeeName: 'कर्मचारी का नाम',
    employeeCode: 'कर्मचारी कोड',
    paymentDate: 'भुगतान की तारीख',
    monthOfSalary: 'वेतन का माह',
    paymentMethod: 'भुगतान का तरीका',
    daysPresent: 'उपस्थित दिन',
    daysAbsent: 'अनुपस्थित दिन',
    description: 'विवरण',
    amount: 'राशि',
    earnings: 'कमाई',
    deductions: 'कटौतियाँ',
    totalEarnings: 'कुल कमाई',
    overtime: (h) => `ओवरटाइम (${h} घंटे)`,
    advance: 'अग्रिम',
    netPayable: 'शुद्ध देय राशि',
    previouslyPaid: 'पहले भुगतान की गई राशि',
    amountPaid: 'भुगतान की गई राशि',
    employerSign: 'नियोक्ता के हस्ताक्षर',
    employeeSign: 'कर्मचारी के हस्ताक्षर',
    footer: 'यह कंप्यूटर द्वारा बनाई गई वेतन पर्ची है।',
    methods: {
      CASH: 'नकद',
      BANK_TRANSFER: 'बैंक ट्रांसफर',
      UPI: 'UPI',
      CHEQUE: 'चेक',
    },
  },
  gu: {
    salary: 'પગાર',
    salarySlip: 'પગાર સ્લિપ',
    employeeName: 'કર્મચારીનું નામ',
    employeeCode: 'કર્મચારી કોડ',
    paymentDate: 'ચુકવણીની તારીખ',
    monthOfSalary: 'પગારનો મહિનો',
    paymentMethod: 'ચુકવણીની રીત',
    daysPresent: 'હાજર દિવસો',
    daysAbsent: 'ગેરહાજર દિવસો',
    description: 'વિગત',
    amount: 'રકમ',
    earnings: 'કમાણી',
    deductions: 'કપાત',
    totalEarnings: 'કુલ કમાણી',
    overtime: (h) => `ઓવરટાઇમ (${h} કલાક)`,
    advance: 'એડવાન્સ',
    netPayable: 'ચોખ્ખી ચૂકવવાપાત્ર રકમ',
    previouslyPaid: 'અગાઉ ચૂકવેલ રકમ',
    amountPaid: 'ચૂકવેલ રકમ',
    employerSign: 'માલિકની સહી',
    employeeSign: 'કર્મચારીની સહી',
    footer: 'આ કમ્પ્યુટર દ્વારા બનાવેલ પગાર સ્લિપ છે.',
    methods: {
      CASH: 'રોકડ',
      BANK_TRANSFER: 'બેંક ટ્રાન્સફર',
      UPI: 'UPI',
      CHEQUE: 'ચેક',
    },
  },
};

const LOCALES: Record<SlipLanguage, string> = {
  en: 'en-GB',
  hi: 'hi-IN',
  gu: 'gu-IN',
};

const INDIC_FONT_FILES: Record<
  Exclude<SlipLanguage, 'en'>,
  { regular: string; bold: string }
> = {
  hi: {
    regular: 'NotoSansDevanagari-Regular.ttf',
    bold: 'NotoSansDevanagari-Bold.ttf',
  },
  gu: {
    regular: 'NotoSansGujarati-Regular.ttf',
    bold: 'NotoSansGujarati-Bold.ttf',
  },
};

// FeatherFold palette
const C = {
  primary: '#1f3d34',
  primaryDark: '#14201c',
  accent: '#b8894c',
  accentSoft: '#f4ead9',
  cream: '#f7f4ee',
  text: '#1c2b24',
  muted: '#5c6b63',
  border: '#d9ded9',
  rowAlt: '#f6f8f6',
  presentBg: '#e6f2ec',
  presentFg: '#1f6b4a',
  absentBg: '#fbeaea',
  absentFg: '#a33a3a',
};

const fontPath = (file: string) => join(process.cwd(), 'assets', 'fonts', file);

/** Devanagari + Gujarati blocks (and joiners). Everything else uses the Latin font. */
const INDIC_RE = /[\u0900-\u097F\u0A80-\u0AFF\u200C\u200D]/;

const money = (n: number) =>
  `₹ ${Number(n).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function parseDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

type Align = 'left' | 'right' | 'center';

export function buildSalarySlipPdf(data: SalarySlipData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const lang = data.language;
    const t = LABELS[lang];
    const locale = LOCALES[lang];
    // margin 0: all positions are absolute, so pdfkit never auto-adds a page
    const doc = new PDFDocument({ size: 'A4', margin: 0 });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      doc.registerFont('latin', fontPath('NotoSans-Regular.ttf'));
      doc.registerFont('latin-bold', fontPath('NotoSans-Bold.ttf'));
      if (lang !== 'en') {
        doc.registerFont('indic', fontPath(INDIC_FONT_FILES[lang].regular));
        doc.registerFont('indic-bold', fontPath(INDIC_FONT_FILES[lang].bold));
      }
    } catch (err) {
      reject(err);
      return;
    }

    const pageW = doc.page.width;
    const pageH = doc.page.height;
    const left = 40;
    const width = pageW - left * 2;

    /** Split text into runs of Indic vs. non-Indic characters. */
    const segments = (text: string) => {
      const out: Array<{ text: string; indic: boolean }> = [];
      for (const ch of text) {
        const indic = lang !== 'en' && INDIC_RE.test(ch);
        const last = out[out.length - 1];
        if (last && last.indic === indic) last.text += ch;
        else out.push({ text: ch, indic });
      }
      return out;
    };

    const fontFor = (indic: boolean, bold: boolean) =>
      `${indic ? 'indic' : 'latin'}${bold ? '-bold' : ''}`;

    const measure = (text: string, size: number, bold: boolean) =>
      segments(text).reduce((sum, s) => {
        doc.font(fontFor(s.indic, bold)).fontSize(size);
        return sum + doc.widthOfString(s.text);
      }, 0);

    /** Draws text that may mix Latin and Indic scripts, aligned within a box. */
    const drawText = (
      text: string,
      x: number,
      y: number,
      boxWidth: number,
      opts: { size: number; bold?: boolean; align?: Align; color?: string },
    ) => {
      const bold = !!opts.bold;
      const total = measure(text, opts.size, bold);
      let cx = x;
      if (opts.align === 'right') cx = x + boxWidth - total;
      else if (opts.align === 'center') cx = x + (boxWidth - total) / 2;
      doc.fillColor(opts.color ?? C.text);
      for (const s of segments(text)) {
        doc.font(fontFor(s.indic, bold)).fontSize(opts.size);
        doc.text(s.text, cx, y, { lineBreak: false });
        cx += doc.widthOfString(s.text);
      }
    };

    /** Shrinks text until it fits `maxWidth` (min 7pt), then truncates. */
    const fit = (text: string, size: number, bold: boolean, maxWidth: number) => {
      let s = size;
      while (s > 7 && measure(text, s, bold) > maxWidth) s -= 0.5;
      let out = text;
      while (out.length > 1 && measure(out, s, bold) > maxWidth) {
        out = `${out.slice(0, -2).trimEnd()}…`;
      }
      return { text: out, size: s };
    };

    const drawFitted = (
      text: string,
      x: number,
      y: number,
      boxWidth: number,
      opts: { size: number; bold?: boolean; align?: Align; color?: string },
    ) => {
      const f = fit(text, opts.size, !!opts.bold, boxWidth);
      drawText(f.text, x, y, boxWidth, { ...opts, size: f.size });
    };

    const monthLabel = new Date(data.year, data.month - 1, 1).toLocaleDateString(
      locale,
      { month: 'long', year: 'numeric' },
    );
    const paymentDate = parseDate(data.paymentDate).toLocaleDateString(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const methodLabel =
      t.methods[data.paymentMethod] ?? data.paymentMethod.replace(/_/g, ' ');

    // ───────── Header band ─────────
    doc.rect(0, 0, pageW, 96).fill(C.primary);
    doc.rect(0, 96, pageW, 3).fill(C.accent);

    // Brand name with accent F letters
    let bx = left;
    for (const [part, color] of [
      ['F', C.accent],
      ['eather', C.cream],
      ['F', C.accent],
      ['old', C.cream],
    ] as const) {
      drawText(part, bx, 36, 200, { size: 22, bold: true, color });
      bx += measure(part, 22, true);
    }

    drawFitted(t.salarySlip, left + width - 260, 30, 260, {
      size: 20,
      bold: true,
      align: 'right',
      color: C.cream,
    });
    drawFitted(monthLabel, left + width - 260, 58, 260, {
      size: 12,
      align: 'right',
      color: '#e6c993',
    });

    // ───────── Title: Salary - Employee name ─────────
    drawFitted(`${t.salary} - ${data.employeeName}`, left, 122, width, {
      size: 17,
      bold: true,
      align: 'center',
      color: C.primary,
    });

    // ───────── Employee / payment info card ─────────
    const cardY = 158;
    const cardH = 98;
    doc
      .roundedRect(left, cardY, width, cardH, 6)
      .lineWidth(0.8)
      .fillAndStroke(C.cream, C.border);
    doc.rect(left, cardY + 10, 3, cardH - 20).fill(C.accent);

    const colW = width / 3;
    const field = (
      label: string,
      value: string,
      col: number,
      row: number,
      span = 1,
    ) => {
      const x = left + 18 + col * colW;
      const y = cardY + 14 + row * 44;
      const w = colW * span - 22;
      drawFitted(label, x, y, w, { size: 8.5, color: C.muted });
      drawFitted(value, x, y + 14, w, { size: 11.5, bold: true });
    };
    field(t.employeeName, data.employeeName, 0, 0, 2);
    field(t.employeeCode, data.employeeCode, 2, 0);
    field(t.paymentDate, paymentDate, 0, 1);
    field(t.monthOfSalary, monthLabel, 1, 1);
    field(t.paymentMethod, methodLabel, 2, 1);

    // ───────── Attendance boxes ─────────
    const attY = cardY + cardH + 18;
    const attH = 54;
    const gap = 14;
    const attW = (width - gap) / 2;
    const attBox = (
      x: number,
      label: string,
      value: number,
      bg: string,
      fg: string,
    ) => {
      doc.roundedRect(x, attY, attW, attH, 6).fill(bg);
      drawFitted(label, x + 16, attY + 10, attW - 90, {
        size: 10,
        bold: true,
        color: fg,
      });
      drawText(String(value), x + attW - 70, attY + 12, 54, {
        size: 24,
        bold: true,
        align: 'right',
        color: fg,
      });
    };
    attBox(left, t.daysPresent, data.daysPresent, C.presentBg, C.presentFg);
    attBox(left + attW + gap, t.daysAbsent, data.daysAbsent, C.absentBg, C.absentFg);

    // ───────── Earnings / deductions table ─────────
    let y = attY + attH + 22;
    const rowH = 26;
    const pad = 14;
    const valW = 170;

    doc.rect(left, y, width, rowH).fill(C.primary);
    drawText(t.description, left + pad, y + 7, width - valW - pad * 2, {
      size: 10.5,
      bold: true,
      color: C.cream,
    });
    drawText(t.amount, left + width - valW - pad, y + 7, valW, {
      size: 10.5,
      bold: true,
      align: 'right',
      color: C.cream,
    });
    y += rowH;

    const section = (label: string) => {
      doc.rect(left, y, width, 22).fill(C.accentSoft);
      drawFitted(label.toUpperCase(), left + pad, y + 5.5, width - pad * 2, {
        size: 9,
        bold: true,
        color: C.accent,
      });
      y += 22;
    };

    let zebra = 0;
    const line = (
      label: string,
      value: string,
      opts: { bold?: boolean; color?: string } = {},
    ) => {
      if (zebra++ % 2 === 1) doc.rect(left, y, width, rowH).fill(C.rowAlt);
      drawFitted(label, left + pad, y + 7, width - valW - pad * 2, {
        size: 10.5,
        bold: opts.bold,
        color: opts.color,
      });
      drawText(value, left + width - valW - pad, y + 7, valW, {
        size: 10.5,
        bold: opts.bold,
        align: 'right',
        color: opts.color,
      });
      doc
        .moveTo(left, y + rowH)
        .lineTo(left + width, y + rowH)
        .lineWidth(0.5)
        .strokeColor(C.border)
        .stroke();
      y += rowH;
    };

    const totalEarnings = data.salary + data.overtimeAmount;
    const netPayable = totalEarnings - data.advance;

    section(t.earnings);
    zebra = 0;
    line(t.salary, money(data.salary));
    line(t.overtime(Number(data.overtimeHours)), money(data.overtimeAmount));
    line(t.totalEarnings, money(totalEarnings), { bold: true });

    section(t.deductions);
    zebra = 0;
    line(t.advance, `- ${money(data.advance)}`, { color: C.absentFg });

    // Net payable
    doc.rect(left, y, width, rowH + 4).fill(C.primary);
    drawFitted(t.netPayable, left + pad, y + 9, width - valW - pad * 2, {
      size: 11.5,
      bold: true,
      color: C.cream,
    });
    drawText(money(netPayable), left + width - valW - pad, y + 9, valW, {
      size: 11.5,
      bold: true,
      align: 'right',
      color: C.cream,
    });
    y += rowH + 4;

    // Payments made earlier for this month, shown before this payment
    zebra = 0;
    line(t.previouslyPaid, money(data.previouslyPaid));
    y += 10;

    // Amount paid (highlight)
    doc.roundedRect(left, y, width, 38, 6).fill(C.accent);
    drawFitted(t.amountPaid, left + pad, y + 10, width - valW - pad * 2, {
      size: 13,
      bold: true,
      color: C.primaryDark,
    });
    drawText(money(data.amountPaid), left + width - valW - pad, y + 10, valW, {
      size: 14,
      bold: true,
      align: 'right',
      color: C.primaryDark,
    });
    y += 38;

    // ───────── Signatures + footer ─────────
    const signY = pageH - 120;
    const signW = 190;
    for (const [x, label] of [
      [left, t.employerSign],
      [left + width - signW, t.employeeSign],
    ] as const) {
      doc
        .moveTo(x, signY)
        .lineTo(x + signW, signY)
        .lineWidth(0.8)
        .strokeColor(C.muted)
        .stroke();
      drawFitted(label, x, signY + 6, signW, {
        size: 9,
        color: C.muted,
        align: 'center',
      });
    }

    doc.rect(0, pageH - 44, pageW, 44).fill(C.primary);
    doc.rect(0, pageH - 44, pageW, 2).fill(C.accent);
    drawFitted(t.footer, left, pageH - 28, width, {
      size: 9,
      align: 'center',
      color: C.cream,
    });

    doc.end();
  });
}
