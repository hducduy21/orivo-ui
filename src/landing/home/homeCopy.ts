import type { Lang } from '../../data/copy'
import type { CustomerCountry, ProjectTimeline, ProjectType } from '../../api/types'

const ICON = {
  doc: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 17c2-3 3 1 5-2s2 1 3 0',
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3',
  chat: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  plus: 'M12 5v14M5 12h14',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
}

export const TYPE_ICON: Record<ProjectType, string> = {
  WEBSITE:
    'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15 15 0 014 10 15 15 0 01-4 10 15 15 0 01-4-10 15 15 0 014-10z',
  TOOLS:
    'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  BOT: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2zM8 10h.01M12 10h.01M16 10h.01',
  SHEET_APP: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  MOBILE_APP: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zM12 18h.01',
  BUSINESS_SITE: 'M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0',
  OTHER: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z',
}

export const LEAD_TIMELINES: ProjectTimeline[] = ['URGENT', 'ORIVO_ESTIMATE', 'LONG_TERM']

type TitleText = { t: string; d: string }

export interface StarterCopy {
  label: string
  step: (n: number, name: string) => string
  duration: string
  stepNames: [string, string, string, string]
  q1: string
  q1Sub: string
  typeGroup: string
  types: Record<ProjectType, TitleText>
  haveAccount: string
  signIn: string
  next: string
  back: string
  q2: (type: string) => string
  q2Sub: string
  descLabel: string
  descPlaceholder: string
  timeLabel: string
  timelines: Record<ProjectTimeline, string>
  q3: string
  q3Sub: string
  email: string
  emailPlaceholder: string
  phone: string
  phonePlaceholder: string
  country: string
  countries: Record<CustomerCountry, string>
  submit: string
  sending: string
  noCommit: string
  successTitle: string
  successText: (type: string) => string
  restart: string
  errors: {
    type: string
    description: string
    email: string
    phone: string
    rateLimited: string
    generic: string
  }
}

export interface HomeCopy {
  nav: {
    label: string
    home: string
    portal: string
    process: string
    why: string
    about: string
    signIn: string
    dashboard: string
    start: string
    menu: string
  }
  hero: {
    pill: string
    h1a: string
    h1b: string
    sub: string
    afterLabel: string
    after: TitleText[]
    chipsLabel: string
    chips: [string, string, string]
  }
  starter: StarterCopy
  portal: {
    eyebrow: string
    title: string
    phoneAlt: string
    items: (TitleText & { icon: string })[]
    phone: {
      title: string
      project: string
      stage: string
      loop: string
      cr: string
      crSub: string
      deposit: string
      depositSub: string
      paid: string
      balance: string
      balanceSub: string
      held: string
      msg: string
      loopChip: string
      loopChipSub: string
      quote: string
      quoteValue: string
      deployed: string
      deployedSub: string
    }
  }
  process: {
    eyebrow: string
    title: string
    sub: string
    drag: string
    prev: string
    next: string
    view: string
    face: string
    cubeLabel: string
    current: (n: number, name: string) => string
    stages: TitleText[]
  }
  why: { title: string; items: TitleText[] }
  final: { title: string; sub: string; cta: string; note: string }
  footer: { tagline: string; services: string; copy: string }
}

const vi: HomeCopy = {
  nav: {
    label: 'Chính',
    home: 'Orivo, trang chủ',
    portal: 'Cổng dự án',
    process: 'Quy trình',
    why: 'Why us?',
    about: 'Giới thiệu',
    signIn: 'Đăng nhập',
    dashboard: 'Bảng điều khiển',
    start: 'Bắt đầu dự án',
    menu: 'Menu',
  },
  hero: {
    pill: 'Outsource AI Studio',
    h1a: 'Sức mạnh AI,',
    h1b: 'trách nhiệm con\u00a0người',
    sub: 'Chọn loại sản phẩm, mô tả vài dòng. Đội AI agent của Orivo gửi báo giá cố định trong 48 giờ, kỹ sư thật chịu trách nhiệm theo hợp đồng.',
    afterLabel: 'Sau khi gửi',
    after: [
      { t: 'Gửi dự án', d: 'ngay trong khung bên cạnh.' },
      { t: 'Nhận báo giá cố định', d: 'trong 48 giờ, ký hợp đồng online.' },
      { t: 'Theo dõi team agent làm', d: 'từng ngày trong app.' },
    ],
    chipsLabel: 'Cam kết',
    chips: ['Bảo hành 1 năm', 'Production', 'Hợp đồng & Thỏa thuận bảo mật thông tin'],
  },
  starter: {
    label: 'Bắt đầu dự án của bạn',
    step: (n, name) => `BƯỚC ${n}/3 · ${name}`,
    duration: 'Mất khoảng 1 phút',
    stepNames: ['Sản phẩm', 'Mô tả', 'Liên hệ', 'Hoàn tất'],
    q1: 'Bạn muốn làm gì?',
    q1Sub: 'Chưa chắc? Chọn "Thứ khác", Orivo tư vấn.',
    typeGroup: 'Loại sản phẩm',
    types: {
      WEBSITE: { t: 'Web app', d: 'Hệ thống web, SaaS, cổng khách hàng' },
      MOBILE_APP: { t: 'Mobile App', d: 'iOS, Android, cross-platform' },
      BUSINESS_SITE: { t: 'Website & Bán hàng', d: 'Landing page, website công ty, bán hàng online' },
      TOOLS: { t: 'Hệ thống quản lý', d: 'CRM, ERP, POS, kho, công cụ nội bộ' },
      BOT: { t: 'AI & Chatbot', d: 'Chatbot Zalo/Telegram, trợ lý AI, tự động hóa' },
      SHEET_APP: { t: 'Sheet App', d: 'Google Sheets, Excel có logic' },
      OTHER: { t: 'Thứ khác', d: 'Bất kỳ sản phẩm công nghệ nào' },
    },
    haveAccount: 'Đã có tài khoản?',
    signIn: 'Đăng nhập',
    next: 'Tiếp tục →',
    back: '← Quay lại',
    q2: (type) => `Kể ngắn về ${type} của bạn`,
    q2Sub: 'Vài dòng là đủ. Chi tiết chúng ta bổ sung sau.',
    descLabel: 'Mô tả dự án',
    descPlaceholder: 'VD: Website bán cà phê hạt, có giỏ hàng, thanh toán QR và trang quản lý đơn.',
    timeLabel: 'Thời gian',
    timelines: {
      URGENT: 'Gấp, dưới 10 ngày',
      ORIVO_ESTIMATE: 'Orivo ước tính',
      LONG_TERM: 'Phát triển liên tục',
    },
    q3: 'Gần xong! Nhận báo giá trong 48 giờ',
    q3Sub: 'Orivo dùng email và số điện thoại này để liên hệ với bạn về dự án.',
    email: 'Email',
    emailPlaceholder: 'ban@congty.vn',
    phone: 'Số điện thoại',
    phonePlaceholder: '09xx xxx xxx',
    country: 'Quốc gia',
    countries: { VIETNAM: 'Việt Nam', GLOBAL: 'Quốc tế' },
    submit: 'Gửi dự án →',
    sending: 'Đang gửi…',
    noCommit: 'Không cam kết cho đến khi ký hợp đồng.',
    successTitle: 'Đã nhận dự án!',
    successText: (type) => `Orivo sẽ liên hệ với bạn trong 48 giờ về ${type} của bạn.`,
    restart: 'Gửi dự án khác',
    errors: {
      type: 'Vui lòng chọn loại sản phẩm.',
      description: 'Vui lòng mô tả dự án (tối đa 10000 ký tự).',
      email: 'Email không hợp lệ.',
      phone: 'Số điện thoại phải có 8 đến 20 chữ số.',
      rateLimited: 'Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau.',
      generic: 'Chưa gửi được. Vui lòng thử lại.',
    },
  },
  portal: {
    eyebrow: 'Cổng dự án',
    title: 'Gửi xong, mọi thứ diễn ra trong app.',
    phoneAlt: 'Điện thoại 3D đang mở cổng dự án Orivo',
    items: [
      {
        t: 'Báo giá & ký hợp đồng',
        d: 'Báo giá cố định trong 48 giờ. Hợp đồng, phụ lục và NDA ký ngay trên trình duyệt.',
        icon: ICON.doc,
      },
      {
        t: 'Theo dõi tiến độ',
        d: 'Giai đoạn, phần trăm hoàn thành, sprint và backlog, cập nhật liên tục.',
        icon: ICON.chart,
      },
      {
        t: 'Thanh toán bằng QR',
        d: 'Đặt cọc, thanh toán từng đợt qua PayOS. Hoá đơn tự cập nhật.',
        icon: ICON.qr,
      },
      {
        t: 'Nhắn với team',
        d: 'Chat trực tiếp với đội đang làm dự án, gửi kèm tệp và tài liệu.',
        icon: ICON.chat,
      },
      {
        t: 'Yêu cầu thay đổi',
        d: 'Cần thêm việc? Gửi yêu cầu, nhận báo giá, ký phụ lục, team làm.',
        icon: ICON.plus,
      },
      {
        t: 'Thông báo kịp thời',
        d: 'Trong app và qua email, bằng tiếng Việt hoặc tiếng Anh.',
        icon: ICON.bell,
      },
    ],
    phone: {
      title: 'Dự án của bạn',
      project: 'Website bán hàng',
      stage: 'Phát triển',
      loop: 'Vòng lặp #2',
      cr: 'Phụ lục CR-02 chờ bạn ký',
      crSub: 'Team bắt đầu ngay khi bạn ký.',
      deposit: 'Đặt cọc 50%',
      depositSub: 'Qua QR PayOS',
      paid: 'Đã trả',
      balance: 'Số dư cuối',
      balanceSub: 'Trả khi nghiệm thu',
      held: 'Giữ lại',
      msg: 'Nhắn cho team',
      loopChip: 'Vòng lặp phát triển #2',
      loopChipSub: 'Lặp đến khi bạn duyệt',
      quote: 'Báo giá cố định',
      quoteValue: 'trong 48 giờ',
      deployed: '● Đã deploy production',
      deployedSub: 'Bảo hành bug 1 năm',
    },
  },
  process: {
    eyebrow: 'Quy trình',
    title: 'Quy trình làm phần mềm minh bạch qua năm giai đoạn.',
    sub: 'Thuê dev AI mà vẫn biết chính xác dự án đang ở đâu, mỗi ngày, mỗi bước.',
    drag: 'Kéo ngang để xoay hộp',
    prev: 'Giai đoạn trước',
    next: 'Giai đoạn sau',
    view: 'Xem giai đoạn',
    face: 'GIAI ĐOẠN',
    cubeLabel: 'Khối 5 mặt, mỗi mặt là một giai đoạn. Dùng phím mũi tên trái phải để xoay.',
    current: (n, name) => `Giai đoạn ${n}: ${name}`,
    stages: [
      {
        t: 'Yêu cầu',
        d: 'Gửi dự án và Orivo sẽ liên hệ tìm hiểu, phân tích những gì bạn muốn làm.',
      },
      { t: 'Xác nhận', d: 'Báo giá, xác nhận giá và ký hợp đồng.' },
      {
        t: 'Phát triển',
        d: 'Team agent thực hiện sản phẩm của bạn. Bạn có thể theo dõi quá trình này.',
      },
      { t: 'Bàn giao', d: 'Nghiệm thu, đưa lên production.' },
      { t: 'Bảo hành', d: 'Bảo hành 1 năm sau khi lên production.' },
    ],
  },
  why: {
    title: 'Why us?',
    items: [
      {
        t: 'Chi phí',
        d: 'AI tiết kiệm chi phí hơn nhiều lần so với team phát triển thông thường nhưng vẫn đảm bảo chất lượng tốt.',
      },
      {
        t: 'Tốc độ',
        d: 'Team agent làm cả thiết kế, phát triển và kiểm thử, rút ngắn đáng kể thời gian từ ý tưởng đến sản phẩm chạy thật.',
      },
      {
        t: 'Kiến trúc chuẩn, dễ mở rộng',
        d: 'Module rõ ràng, sạch sẽ để nâng cấp và mở rộng về sau.',
      },
      {
        t: 'Kiểm thử E2E tự động',
        d: 'AI Agent viết và chạy kiểm thử xuyên suốt luồng người dùng thật.',
      },
      {
        t: 'Con người chịu trách nhiệm',
        d: 'Kỹ sư kiểm duyệt mọi dòng code. Bảo hành 1 năm, bàn giao đầy đủ mã nguồn theo hợp đồng.',
      },
    ],
  },
  final: {
    title: 'Bắt đầu chỉ mất 1\u00a0phút.',
    sub: 'Chọn loại sản phẩm, mô tả vài dòng, nhận báo giá trong 48 giờ.',
    cta: 'Bắt đầu dự án ↑',
    note: 'Không cam kết cho đến khi bạn ký hợp đồng.',
  },
  footer: { tagline: 'Outsource AI studio', services: 'Dịch vụ', copy: '© 2026 Orivo' },
}

const en: HomeCopy = {
  nav: {
    label: 'Main',
    home: 'Orivo, home',
    portal: 'Project portal',
    process: 'Process',
    why: 'Why us?',
    about: 'About',
    signIn: 'Sign in',
    dashboard: 'Dashboard',
    start: 'Start a project',
    menu: 'Menu',
  },
  hero: {
    pill: 'Outsource AI Studio',
    h1a: 'AI power,',
    h1b: 'human accountability',
    sub: 'Pick a product type and describe it in a few lines. Orivo AI agents send a fixed quote within 48 hours, and real engineers are accountable under contract.',
    afterLabel: 'After you send',
    after: [
      { t: 'Send your project', d: 'right in the box next to this.' },
      { t: 'Get a fixed quote', d: 'within 48 hours and sign online.' },
      { t: 'Follow the agent team', d: 'every day in the app.' },
    ],
    chipsLabel: 'Commitments',
    chips: ['1-year warranty', 'Production', 'Contract & non-disclosure agreement'],
  },
  starter: {
    label: 'Start your project',
    step: (n, name) => `STEP ${n}/3 · ${name}`,
    duration: 'Takes about 1 minute',
    stepNames: ['Product', 'Description', 'Contact', 'Done'],
    q1: 'What do you want to build?',
    q1Sub: 'Not sure? Choose "Something else" and Orivo will advise.',
    typeGroup: 'Product type',
    types: {
      WEBSITE: { t: 'Web app', d: 'Web systems, SaaS, customer portals' },
      MOBILE_APP: { t: 'Mobile App', d: 'iOS, Android, cross-platform' },
      BUSINESS_SITE: { t: 'Website & Online store', d: 'Landing page, company website, online shop' },
      TOOLS: { t: 'Management system', d: 'CRM, ERP, POS, inventory, internal tools' },
      BOT: { t: 'AI & Chatbot', d: 'Zalo/Telegram chatbot, AI assistant, automation' },
      SHEET_APP: { t: 'Sheet App', d: 'Google Sheets, Excel with logic' },
      OTHER: { t: 'Something else', d: 'Any tech product' },
    },
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    next: 'Continue →',
    back: '← Back',
    q2: (type) => `Tell us about your ${type}`,
    q2Sub: 'A few lines are enough. We can add details later.',
    descLabel: 'Project description',
    descPlaceholder: 'E.g. A coffee bean store with a cart, QR payment and an order dashboard.',
    timeLabel: 'Timeline',
    timelines: {
      URGENT: 'Urgent, under 10 days',
      ORIVO_ESTIMATE: 'Orivo estimates',
      LONG_TERM: 'Ongoing development',
    },
    q3: 'Almost done! Get a quote within 48 hours',
    q3Sub: 'Orivo uses this email and phone number to contact you about your project.',
    email: 'Email',
    emailPlaceholder: 'you@company.com',
    phone: 'Phone number',
    phonePlaceholder: '09xx xxx xxx',
    country: 'Country',
    countries: { VIETNAM: 'Vietnamese', GLOBAL: 'Global' },
    submit: 'Send project →',
    sending: 'Sending…',
    noCommit: 'No commitment until you sign a contract.',
    successTitle: 'We got your project!',
    successText: (type) => `Orivo will contact you within 48 hours about your ${type}.`,
    restart: 'Send another project',
    errors: {
      type: 'Please choose a product type.',
      description: 'Please describe the project (10000 characters at most).',
      email: 'Invalid email address.',
      phone: 'The phone number must have 8 to 20 digits.',
      rateLimited: 'Too many submissions. Please try again later.',
      generic: 'Could not send your project. Please try again.',
    },
  },
  portal: {
    eyebrow: 'Project portal',
    title: 'Once you send it, everything happens in the app.',
    phoneAlt: '3D phone showing the Orivo project portal',
    items: [
      {
        t: 'Quote and contract signing',
        d: 'A fixed quote within 48 hours. Contracts, appendices and NDAs are signed in the browser.',
        icon: ICON.doc,
      },
      {
        t: 'Progress tracking',
        d: 'Stage, percent complete, sprint and backlog, always up to date.',
        icon: ICON.chart,
      },
      {
        t: 'QR payments',
        d: 'Deposit and instalments through PayOS. Invoices update themselves.',
        icon: ICON.qr,
      },
      {
        t: 'Message the team',
        d: 'Chat directly with the team on your project, with files and documents.',
        icon: ICON.chat,
      },
      {
        t: 'Change requests',
        d: 'Need more work? Send a request, get a quote, sign the appendix, the team builds.',
        icon: ICON.plus,
      },
      {
        t: 'Timely notifications',
        d: 'In the app and by email, in Vietnamese or English.',
        icon: ICON.bell,
      },
    ],
    phone: {
      title: 'Your projects',
      project: 'Online store',
      stage: 'Build',
      loop: 'Loop #2',
      cr: 'Appendix CR-02 awaits your signature',
      crSub: 'The team starts as soon as you sign.',
      deposit: '50% deposit',
      depositSub: 'Via PayOS QR',
      paid: 'Paid',
      balance: 'Final balance',
      balanceSub: 'Paid on acceptance',
      held: 'Held',
      msg: 'Message the team',
      loopChip: 'Development loop #2',
      loopChipSub: 'Iterate until you approve',
      quote: 'Fixed quote',
      quoteValue: 'within 48 hours',
      deployed: '● Deployed to production',
      deployedSub: '1-year bug warranty',
    },
  },
  process: {
    eyebrow: 'Process',
    title: 'Transparent software delivery in five stages.',
    sub: 'Hire AI developers and still know exactly where your project is, every day, every step.',
    drag: 'Drag sideways to rotate the box',
    prev: 'Previous stage',
    next: 'Next stage',
    view: 'View stage',
    face: 'STAGE',
    cubeLabel: 'Five-sided box, one stage per side. Use the left and right arrow keys to rotate.',
    current: (n, name) => `Stage ${n}: ${name}`,
    stages: [
      {
        t: 'Requirements',
        d: 'Send your project and Orivo will contact you to study what you want to build.',
      },
      { t: 'Confirm', d: 'Quote, price confirmation and contract signing.' },
      { t: 'Build', d: 'The agent team builds your product. You can follow the process.' },
      { t: 'Handover', d: 'Acceptance and release to production.' },
      { t: 'Warranty', d: '1-year warranty after release to production.' },
    ],
  },
  why: {
    title: 'Why us?',
    items: [
      {
        t: 'Cost',
        d: 'AI costs many times less than a conventional development team while keeping quality high.',
      },
      {
        t: 'Speed',
        d: 'The agent team designs, builds and tests, greatly shortening the time from idea to a live product.',
      },
      {
        t: 'Sound, scalable architecture',
        d: 'Clear, clean modules that are easy to upgrade and extend later.',
      },
      { t: 'Automated E2E testing', d: 'AI agents write and run tests across real user flows.' },
      {
        t: 'Human accountability',
        d: 'Engineers review every line of code. 1-year warranty and full source code under contract.',
      },
    ],
  },
  final: {
    title: 'Getting started takes 1\u00a0minute.',
    sub: 'Pick a product type, describe it in a few lines, get a quote within 48 hours.',
    cta: 'Start a project ↑',
    note: 'No commitment until you sign a contract.',
  },
  footer: { tagline: 'Outsource AI studio', services: 'Services', copy: '© 2026 Orivo' },
}

export const HOME_COPY: Record<Lang, HomeCopy> = { vi, en }
