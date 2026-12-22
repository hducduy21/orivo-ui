import type { Lang } from '../data/copy'

export type LandingCopy = {
  nav: {
    process: string
    portal: string
    products: string
    warranty: string
    pricing: string
    signin: string
    cta: string
  }
  hero: {
    pill: string
    h1a: string
    h1b: string
    sub: string
    cta1: string
    cta2: string
    chips: [string, string, string]
    rating: string
    visualAlt: string
  }
  chipsFloat: {
    loop: string
    loopSub: string
    quote: string
    quoteVal: string
    deployed: string
    deployedSub: string
  }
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
  }
  scroll: string
  tech: string
  warranty: {
    title: string
    stats: { k: string; l: string }[]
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
    stages: { t: string; d: string }[]
  }
  portal: {
    eyebrow: string
    title: string
    items: { t: string; d: string; icon: string }[]
  }
  products: {
    eyebrow: string
    title: string
    sub: string
    items: { t: string; d: string; icon: string }[]
    audienceTitle: string
    audience: { t: string; d: string; h: string }[]
  }
  pricing: {
    eyebrow: string
    title: string
    cta: string
    note: string
    ref: string
    factors: { t: string; d: string }[]
  }
  after: {
    eyebrow: string
    title: string
    items: { t: string; p: string; d: string }[]
  }
  final: {
    title: string
    cta: string
    note: string
    cardLine: string
    cardWarranty: string
    backTitle: string
    backSub: string
    cardAlt: string
  }
  footer: { tagline: string; cols: { h: string; items: string[] }[]; copy: string }
}

const ICON = {
  chart: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  doc: 'M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 17c2-3 3 1 5-2s2 1 3 0',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3',
  plus: 'M12 5v14M5 12h14',
  chat: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  bell: 'M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  globe:
    'M12 2a10 10 0 100 20 10 10 0 000-20zM2 12h20M12 2a15 15 0 014 10 15 15 0 01-4 10 15 15 0 01-4-10 15 15 0 014-10z',
  cog: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  bot: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2zM8 10h.01M12 10h.01M16 10h.01',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  mobile: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zM12 18h.01',
  bolt: 'M13 2L3 14h7l-1 8 10-12h-7l1-8z',
}

const vi: LandingCopy = {
  nav: {
    process: 'Quy trình',
    portal: 'Cổng dự án',
    products: 'Sản phẩm',
    warranty: 'Bảo hành',
    pricing: 'Bảng giá',
    signin: 'Đăng nhập',
    cta: 'Gửi dự án',
  },
  hero: {
    pill: 'Outsource AI Studio',
    h1a: 'Sức mạnh AI,',
    h1b: 'trách nhiệm con\u00a0người',
    sub: 'Orivo là đội ngũ AI Agent phát triển phần mềm thế hệ mới với quy trình kỹ thuật chuẩn mực. Chúng tôi bàn giao sản phẩm nhanh hơn với chi phí tối ưu, đảm bảo khả năng mở rộng, bảo trì lâu dài nhờ kiểm thử End-to-End tự động. Phía sau mỗi sản phẩm là Software Engineer trực tiếp giám sát, xử lý mọi vấn đề kỹ thuật và cam kết trách nhiệm rõ ràng theo hợp đồng.',
    cta1: 'Gửi dự án →',
    cta2: 'Nói chuyện với người thật',
    chips: ['Bảo hành bug 1 năm', 'Deploy lên production', 'Hợp đồng & NDA'],
    rating: '4.9/5 từ 18 khách hàng pilot',
    visualAlt:
      'Minh hoạ đội ngũ AI Orivo phát triển phần mềm theo yêu cầu: vòng lặp phát triển, báo giá và deploy lên production',
  },
  chipsFloat: {
    loop: 'Vòng lặp phát triển #2',
    loopSub: 'Lặp đến khi bạn duyệt',
    quote: 'Báo giá cố định',
    quoteVal: 'trong 48 giờ',
    deployed: '● Đã deploy production',
    deployedSub: 'Bảo hành bug 1 năm',
  },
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
  },
  scroll: 'Cuộn để khám phá',
  tech: 'Công nghệ chúng tôi dùng',
  warranty: {
    title: 'Why us?',
    stats: [
      {
        k: 'Tốc độ & Tối ưu chi phí',
        l: 'Tất cả quy trình thiết kế - phát triển - kiểm thử đều thực hiện bởi team agent giúp rút ngắn đáng kể thời gian từ ý tưởng đến sản phẩm chạy thật (MVP), tối ưu ngân sách trên từng tính năng.',
      },
      {
        k: 'Kiến trúc chuẩn, dễ mở rộng & bảo trì',
        l: 'Không phải "code chạy được rồi bỏ". Mọi module đều được tổ chức theo cấu trúc rõ ràng, sạch sẽ để đội ngũ của bạn dễ dàng nâng cấp và mở rộng về sau.',
      },
      {
        k: 'Kiểm thử End-to-End (E2E) tự động',
        l: 'Hệ thống AI Agent thực hiện viết và chạy kiểm thử xuyên suốt luồng người dùng thật, giúp phát hiện lỗi sớm trước khi tính năng đến tay khách hàng.',
      },
      {
        k: 'Con người chịu trách nhiệm theo hợp đồng',
        l: 'Mọi dòng code, thiết kế kiến trúc và vấn đề bảo mật đều do kỹ sư kiểm duyệt. Orivo cam kết bảo hành, hỗ trợ sửa lỗi trong vòng 1 năm và bàn giao đầy đủ quyền sở hữu mã nguồn theo đúng hợp đồng.',
      },
    ],
  },
  process: {
    eyebrow: 'Quy trình',
    title: 'Quy trình làm phần mềm minh bạch qua bốn giai đoạn.',
    sub: 'Thuê dev AI mà vẫn biết chính xác dự án đang ở đâu, mỗi ngày, mỗi bước.',
    drag: 'Kéo ngang để xoay hộp',
    prev: 'Giai đoạn trước',
    next: 'Giai đoạn sau',
    view: 'Xem giai đoạn',
    face: 'GIAI ĐOẠN',
    stages: [
      { t: 'Yêu cầu', d: 'Gửi dự án và Orivo tìm hiểu, phân tích những gì bạn muốn làm.' },
      { t: 'Xác nhận', d: 'Báo giá, xác nhận giá và ký hợp đồng.' },
      {
        t: 'Phát triển',
        d: 'Team agent thực hiện sản phẩm của bạn. Bạn có thể theo dõi quá trình này.',
      },
      { t: 'Bàn giao', d: 'Nghiệm thu, đưa lên production.' },
    ],
  },
  portal: {
    eyebrow: 'Cổng dự án',
    title: 'Mọi thứ về dự án, trong một cổng.',
    items: [
      {
        t: 'Theo dõi tiến độ dự án phần mềm',
        d: 'Giai đoạn, phần trăm hoàn thành, sprint và backlog, cập nhật liên tục.',
        icon: ICON.chart,
      },
      {
        t: 'Ký hợp đồng online',
        d: 'Hợp đồng, phụ lục và NDA ký ngay trên trình duyệt, không cần in giấy.',
        icon: ICON.doc,
      },
      {
        t: 'Thanh toán bằng QR',
        d: 'Hoá đơn rõ ràng từng khoản. Quét mã PayOS, hoá đơn tự cập nhật khi Orivo nhận tiền.',
        icon: ICON.qr,
      },
      {
        t: 'Yêu cầu thay đổi',
        d: 'Cần thêm việc ngoài hợp đồng? Gửi yêu cầu, nhận báo giá, ký phụ lục, team làm.',
        icon: ICON.plus,
      },
      {
        t: 'Nhắn với team',
        d: 'Chat trực tiếp với đội đang làm dự án, gửi kèm tệp và tài liệu.',
        icon: ICON.chat,
      },
      {
        t: 'Thông báo kịp thời',
        d: 'Báo giá, hợp đồng, hoá đơn và tiến độ, trong app và qua email, bằng tiếng Việt hoặc tiếng Anh.',
        icon: ICON.bell,
      },
    ],
  },
  products: {
    eyebrow: 'Chúng tôi xây gì',
    title: 'Phát triển phần mềm theo yêu cầu. Mọi sản phẩm số.',
    sub: 'Xây dựng ứng dụng web bằng AI và mọi sản phẩm số khác. Chọn loại sản phẩm khi gửi dự án. Chưa chắc là loại nào? Chọn "Sản phẩm khác", chúng tôi tư vấn.',
    items: [
      {
        t: 'Thiết kế website theo yêu cầu',
        d: 'Landing page, trang bán hàng, ứng dụng web xây dựng bằng AI. Tối ưu di động, hỗ trợ đa ngôn ngữ.',
        icon: ICON.globe,
      },
      {
        t: 'Công cụ nội bộ',
        d: 'Admin panel, dashboard và công cụ vận hành cho đội ngũ của bạn.',
        icon: ICON.cog,
      },
      {
        t: 'Bot',
        d: 'Bot Zalo, Telegram và các nền tảng chat khác, trả lời và xử lý việc thay bạn.',
        icon: ICON.bot,
      },
      {
        t: 'Sheet App',
        d: 'Google Sheets, Excel có logic: biến bảng tính thành ứng dụng thật.',
        icon: ICON.grid,
      },
      { t: 'Mobile App', d: 'Ứng dụng iOS, Android hoặc cross-platform.', icon: ICON.mobile },
      {
        t: 'Sản phẩm khác',
        d: 'Bất kỳ sản phẩm công nghệ nào. Mô tả nhu cầu, chúng tôi đánh giá và tư vấn.',
        icon: ICON.bolt,
      },
    ],
    audienceTitle: 'Phù hợp mọi quy mô, từ cá nhân đến doanh nghiệp trên 1.000 nhân viên',
    audience: [
      { t: 'Cá nhân & freelancer', d: 'Portfolio, side project, công cụ cá nhân.', h: '130px' },
      {
        t: 'Shop, cửa hàng, F&B',
        d: 'Shop online, cửa hàng dịch vụ, nhà hàng, quán cà phê.',
        h: '160px',
      },
      {
        t: 'Hộ kinh doanh & DN nhỏ',
        d: 'Hộ kinh doanh, DN một thành viên, dưới 100 nhân viên.',
        h: '190px',
      },
      {
        t: 'Doanh nghiệp vừa & lớn',
        d: 'Từ 100 đến trên 1.000 nhân viên, cần NDA và hợp đồng chặt chẽ.',
        h: '220px',
      },
    ],
  },
  pricing: {
    eyebrow: 'Bảng giá',
    title: 'Báo giá phần mềm cho từng yêu cầu cụ thể',
    cta: 'Nhận báo giá miễn phí →',
    note: 'Không cam kết cho đến khi bạn ký hợp đồng.',
    ref: 'Giá tham khảo',
    factors: [
      { t: '699k – 2 triệu', d: 'Thiết kế landing page' },
      { t: 'Từ 5 triệu', d: 'Hệ thống app nhỏ – trung bình' },
      { t: 'Từ 30 triệu', d: 'Hệ thống enterprise' },
    ],
  },
  after: {
    eyebrow: 'Sau bàn giao',
    title: 'Lên sóng rồi, vẫn có chúng tôi',
    items: [
      {
        t: 'Bảo hành bug 1 năm',
        p: 'Miễn phí',
        d: 'Lỗi phát sinh trong 12 tháng sau bàn giao, team sửa không tính phí.',
      },
      {
        t: 'Deploy lên production',
        p: 'Đi kèm dự án',
        d: 'Đưa sản phẩm lên môi trường thật và kiểm tra cùng bạn trước khi nghiệm thu.',
      },
      {
        t: 'Yêu cầu thay đổi',
        p: 'Báo giá riêng',
        d: 'Thêm tính năng bất cứ lúc nào: gửi yêu cầu, xác nhận giá, ký phụ lục, team làm.',
      },
    ],
  },
  final: {
    title: 'Sẵn sàng lên sóng?',
    cta: 'Gửi dự án →',
    note: 'Không cam kết cho đến khi bạn ký hợp đồng.',
    cardLine: 'Thiết kế · Code · Deploy',
    cardWarranty: 'BẢO HÀNH BUG 1 NĂM',
    backTitle: 'Báo giá trong 48 giờ',
    backSub: 'Giá cố định. Hợp đồng rõ ràng.',
    cardAlt: 'Thẻ dự án Orivo xoay trong không gian 3D',
  },
  footer: {
    tagline: 'Outsource AI studio',
    cols: [{ h: 'Dịch vụ', items: ['Quy trình', 'Cổng dự án', 'Bảng giá', 'Bảo hành'] }],
    copy: '© 2026 Orivo',
  },
}

const en: LandingCopy = {
  nav: {
    process: 'Process',
    portal: 'Project portal',
    products: 'Products',
    warranty: 'Warranty',
    pricing: 'Pricing',
    signin: 'Sign in',
    cta: 'Submit a project',
  },
  hero: {
    pill: 'Outsource AI Studio',
    h1a: 'AI-Powered,',
    h1b: 'Human-Accountable',
    sub: 'Orivo is a next-generation AI Agent software development team built on rigorous engineering standards. We deliver products faster at an optimal cost, ensuring scalability and long-term maintainability through automated End-to-End testing. Behind every product is a Software Engineer directly overseeing quality, resolving technical challenges, and standing behind clear contractual commitments.',
    cta1: 'Submit a project →',
    cta2: 'Talk to a real person',
    chips: ['1-year bug warranty', 'Deployed to production', 'Contract & NDA'],
    rating: '4.9/5 from 18 pilot customers',
    visualAlt:
      'Illustration of the Orivo AI team building custom software: development loop, fixed quote and production deploy',
  },
  chipsFloat: {
    loop: 'Development loop #2',
    loopSub: 'Iterate until you approve',
    quote: 'Fixed quote',
    quoteVal: 'within 48 hours',
    deployed: '● Deployed to production',
    deployedSub: '1-year bug warranty',
  },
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
  },
  scroll: 'Scroll to explore',
  tech: 'Technology we use',
  warranty: {
    title: 'Why us?',
    stats: [
      {
        k: 'Speed & Cost Efficiency',
        l: 'The entire design, build, and testing workflow is run by our agent team, dramatically shortening time from idea to live MVP while optimizing budget on every feature.',
      },
      {
        k: 'Clean, Scalable & Maintainable Architecture',
        l: 'Not "ship it and forget it" code. Every module is organized in a clear, clean structure so your team can easily upgrade and scale over time.',
      },
      {
        k: 'Automated End-to-End (E2E) Testing',
        l: 'AI Agents write and run tests across real user flows, catching issues early before any feature reaches your customers.',
      },
      {
        k: 'Human Accountability Under Contract',
        l: 'Every line of code, architecture decision, and security concern is reviewed by engineers. Orivo commits to a 1-year bug warranty and full source code ownership under contract.',
      },
    ],
  },
  process: {
    eyebrow: 'Process',
    title: 'Transparent software delivery in four stages.',
    sub: 'With AI developers for hire, you still know exactly where the project is, every day, every step.',
    drag: 'Drag sideways to rotate the box',
    prev: 'Previous stage',
    next: 'Next stage',
    view: 'View stage',
    face: 'STAGE',
    stages: [
      {
        t: 'Requirements',
        d: 'Submit your project and Orivo studies and analyses what you want to build.',
      },
      { t: 'Confirm', d: 'Quote, price confirmation and contract signing.' },
      { t: 'Build', d: 'The agent team builds your product. You can follow the process.' },
      { t: 'Handover', d: 'Acceptance and release to production.' },
    ],
  },
  portal: {
    eyebrow: 'Project portal',
    title: 'Everything about your project, in one portal.',
    items: [
      {
        t: 'Track software project progress online',
        d: 'Stage, percent complete, sprint and backlog, always up to date.',
        icon: ICON.chart,
      },
      {
        t: 'Sign contracts online',
        d: 'Contracts, appendices and NDAs signed in the browser, no printing.',
        icon: ICON.doc,
      },
      {
        t: 'Pay by QR',
        d: 'Clear invoice per item. Scan the PayOS code and the invoice updates when Orivo receives the money.',
        icon: ICON.qr,
      },
      {
        t: 'Change requests',
        d: 'Need work outside the contract? Submit a request, get a quote, sign the appendix, the team builds.',
        icon: ICON.plus,
      },
      {
        t: 'Message the team',
        d: 'Chat directly with the team on your project, with files and documents.',
        icon: ICON.chat,
      },
      {
        t: 'Timely notifications',
        d: 'Quotes, contracts, invoices and progress, in the app and by email, in Vietnamese or English.',
        icon: ICON.bell,
      },
    ],
  },
  products: {
    eyebrow: 'What we build',
    title: 'Custom software development. Every digital product.',
    sub: 'We build web apps with AI and every other digital product. Pick the product type when you submit. Not sure which one? Choose "Other product" and we will advise.',
    items: [
      {
        t: 'Custom website development',
        d: 'Landing pages, online stores, web apps built with AI. Mobile-friendly and multilingual.',
        icon: ICON.globe,
      },
      {
        t: 'Internal tools',
        d: 'Admin panels, dashboards and operations tools for your team.',
        icon: ICON.cog,
      },
      {
        t: 'Bots',
        d: 'Zalo, Telegram and other chat bots that answer and handle work for you.',
        icon: ICON.bot,
      },
      {
        t: 'Sheet App',
        d: 'Google Sheets and Excel with logic: turn a spreadsheet into a real application.',
        icon: ICON.grid,
      },
      { t: 'Mobile App', d: 'iOS, Android or cross-platform apps.', icon: ICON.mobile },
      {
        t: 'Other product',
        d: 'Any tech product. Describe the need, we assess and advise.',
        icon: ICON.bolt,
      },
    ],
    audienceTitle: 'Fits any size, from individuals to companies with over 1,000 employees',
    audience: [
      {
        t: 'Individuals & freelancers',
        d: 'Portfolios, side projects, personal tools.',
        h: '130px',
      },
      {
        t: 'Shops, stores, F&B',
        d: 'Online shops, service stores, restaurants, cafes.',
        h: '160px',
      },
      {
        t: 'Small businesses',
        d: 'Sole proprietors and companies under 100 employees.',
        h: '190px',
      },
      {
        t: 'Mid-size & large companies',
        d: '100 to over 1,000 employees, needing NDAs and tight contracts.',
        h: '220px',
      },
    ],
  },
  pricing: {
    eyebrow: 'Pricing',
    title: 'A software quote for each specific request',
    cta: 'Get a free quote →',
    note: 'No commitment until you sign the contract.',
    ref: 'Reference prices',
    factors: [
      { t: '699k – 2M VND', d: 'Landing page design' },
      { t: 'From 5M VND', d: 'Small to medium app systems' },
      { t: 'From 30M VND', d: 'Enterprise systems' },
    ],
  },
  after: {
    eyebrow: 'After handover',
    title: 'Live, and we are still here',
    items: [
      {
        t: '1-year bug warranty',
        p: 'Free',
        d: 'Bugs that appear within 12 months after handover are fixed at no charge.',
      },
      {
        t: 'Deploy to production',
        p: 'Included',
        d: 'We put the product in the real environment and check it with you before acceptance.',
      },
      {
        t: 'Change requests',
        p: 'Quoted separately',
        d: 'Add features any time: submit a request, confirm the price, sign the appendix, the team builds.',
      },
    ],
  },
  final: {
    title: 'Ready to go live?',
    cta: 'Submit a project →',
    note: 'No commitment until you sign the contract.',
    cardLine: 'Design · Code · Deploy',
    cardWarranty: '1-YEAR BUG WARRANTY',
    backTitle: 'Quote within 48 hours',
    backSub: 'Fixed price. Clear contract.',
    cardAlt: 'Orivo project card rotating in 3D',
  },
  footer: {
    tagline: 'Outsource AI studio',
    cols: [{ h: 'Services', items: ['Process', 'Project portal', 'Pricing', 'Warranty'] }],
    copy: '© 2026 Orivo',
  },
}

export const LANDING_COPY: Record<Lang, LandingCopy> = { vi, en }
