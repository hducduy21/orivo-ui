export type Lang = 'en' | 'vi'

export const ORIVO_COPY = {
  en: {
    nav: {
      process: 'How it works',
      pricing: 'Pricing',
      team: 'Team',
      signin: 'Sign in',
      cta: 'Start building',
    },
    badgeShort: 'AI-native build studio',
    v2: {
      eyebrow: 'AI-native build studio',
      h1a: 'Every idea',
      h1b: 'deserves a product',
      h1c: 'that ships.',
      sub: 'Web app, mobile, internal tool, or sheet app — tell us what you need. AI drafts it, our team ships it. Live in days, not months.',
      cta1: 'Start building',
      cta2: 'Talk to a human',
    },
    why: {
      title: 'Built for everyone — from solo founders to enterprises',
      sub: 'Three reasons individuals, shops, and businesses of all sizes pick Orivo over freelancers, agencies, or DIY builders.',
      items: [
        { t: 'Ships in days, not quarters', d: 'Our AI build pipeline drafts your product in hours. Senior engineers polish and ship in 5–10 days, end to end.', tag: 'Speed' },
        { t: 'Up to 80% cheaper', d: 'AI does the heavy lifting on layout, copy, and code. You pay for the human polish that actually matters — not for hours of boilerplate.', tag: 'Cost' },
        { t: 'Human quality, every pixel', d: 'A senior designer and engineer own every project. AI accelerates — it does not replace craft, accessibility, or accountability.', tag: 'Quality' },
      ],
    },
    platforms: {
      title: 'One studio. Every digital product.',
      sub: 'From a personal portfolio to a full enterprise platform — we build anything digital.',
      items: [
        { t: 'Web App', d: 'Fast, responsive web applications for any scale — from landing pages to full SaaS products.', icon: 'globe' },
        { t: 'Mobile App', d: 'iOS & Android apps built natively or cross-platform with React Native.', icon: 'mobile' },
        { t: 'Internal Tool', d: 'Dashboards, admin panels, and ops tools that save your team hours every week.', icon: 'cog' },
        { t: 'Sheet App', d: 'Turn your Google Sheets or Airtable into a real app with automations and custom workflows.', icon: 'grid' },
        { t: 'E-commerce', d: 'Online stores with inventory, payments, and order management — ready to sell from day one.', icon: 'bag' },
        { t: 'Landing Page', d: 'High-converting landing pages live in 5 days. A/B tested, SEO-ready, and conversion-focused.', icon: 'bolt' },
      ],
    },
    audience: {
      title: 'Built for every scale',
      sub: "Whether you're a solo creator or a 500-person company — Orivo fits.",
      items: [
        { t: 'Individuals', d: 'Portfolios, side projects, personal tools. Build your idea without a full team behind you.', icon: 'user' },
        { t: 'Shops & Stores', d: 'Get online fast. Bookings, e-commerce, and a site that truly represents your brand.', icon: 'bag' },
        { t: 'Small Business', d: 'Custom apps, internal tools, and websites that grow with your business over time.', icon: 'building' },
        { t: 'Enterprise', d: 'Scalable platforms, deep integrations, and systems built for complex organizations.', icon: 'users' },
      ],
    },
    process: {
      title: 'Four stages. Total visibility.',
      sub: 'You see exactly where your project is — every step, every day.',
      stages: [
        { t: 'Requirements', d: 'A brief call. We capture your goals, audience, content, and brand — then turn it into a structured scope.' },
        { t: 'Confirm', d: 'Receive a clickable design and a fixed quote within 48 hours. Approve, revise, or walk away — no charge.' },
        { t: 'Build', d: 'Our iterative loop — Analysis → Design → Development → Testing → Demo — repeats until you\'re satisfied.' },
        { t: 'Handover', d: 'Receive the live product, source code, documentation, and a 30-day support window. Pay the balance on acceptance.' },
      ],
    },
    services: {
      title: 'Everything you need after launch',
      sub: 'We do not disappear after handover.',
      items: [
        { t: 'Hosting & infrastructure', d: 'We set up fast, reliable hosting sized for your traffic. From VND 220,000 / month.', icon: 'cloud' },
        { t: 'Maintenance & support', d: 'Updates, backups, security patches, and a real human on Slack. From VND 1,900,000 / month.', icon: 'wrench' },
        { t: 'Growth iterations', d: 'Monthly design + copy iterations to improve conversion as you learn. From VND 7,400,000 / month.', icon: 'spark' },
      ],
    },
    pricing: {
      title: 'Priced by scope, not by tier.',
      sub: 'Every project is different — web, mobile, tool, or sheet app. We review what you need, then send a fixed quote in 48 hours.',
      factors: [
        { label: 'Product type', desc: 'Web app, mobile app, internal tool, sheet app — each type sets its own baseline and timeline.' },
        { label: 'Scope & features', desc: 'Number of screens, integrations, and custom functionality drive the timeline and cost.' },
        { label: 'Complexity', desc: 'A simple landing page and a full-stack mobile app with auth are priced very differently.' },
      ],
      cta: 'Get a free quote',
      ctaSub: 'No card. No commitment until you approve the quote.',
      note: 'Fixed quote within 48 hrs · 50% deposit on approval · 50% balance on handover',
    },
    trust: { title: 'Built on the same stack the best teams use' },
    testimonials: {
      title: 'Pilot customers, real numbers',
      sub: "We launched 18 products in our pilot. Here's what they say.",
      items: [
        { q: 'We described our café over coffee. Six days later we had a real website taking online orders. Felt like magic.', name: 'Mai Nguyen', role: 'Owner, Mai\'s Bakery', hue: 20 },
        { q: "I'd quoted VND 150,000,000 from an agency for a site I got from Orivo for VND 35,000,000 — and Orivo was faster, with cleaner code.", name: 'Tan Le', role: 'Co-founder, Loop Logistics', hue: 200 },
      ],
    },
    team: {
      title: 'Built by a founder who ships.',
      sub: 'No layers. No account managers. You work directly with the person who designed and coded this studio.',
      members: [
        {
          name: 'Enzo Hoang',
          role: 'Founder & Full-stack Engineer',
          bio: 'Full-stack engineer and product designer who builds digital products end-to-end — from the first wireframe to production deploy. Started Orivo to make agency-quality products accessible to anyone, fast.',
          stats: [
            { value: '3+', label: 'Years building' },
            { value: '20+', label: 'Products shipped' },
            { value: '100%', label: 'In-house work' },
          ],
          skills: ['React', 'TypeScript', 'Node.js', 'React Native', 'UI Design', 'AI Integration'],
        },
      ],
    },
    finalCta: {
      title: 'Ready to launch?',
      sub: 'Tell us what you need — web, mobile, tool, or sheet app. We send back a design and a fixed quote within 48 hours.',
      cta1: 'Start building',
      note: 'No card. No commitment until you approve the design.',
    },
    footer: {
      tag: 'AI-built digital products, human-quality results.',
      cols: [
        { h: 'Product', items: ['Pricing', 'How it works', 'Sample work', 'Add-ons'] },
        { h: 'Company', items: ['About', 'Team', 'Careers', 'Contact'] },
        { h: 'Legal', items: ['Terms', 'Privacy', 'Security'] },
      ],
      copyright: '© 2026 Orivo Studio · Built in Ho Chi Minh City',
    },
  },

  vi: {
    nav: {
      process: 'Quy trình',
      pricing: 'Bảng giá',
      team: 'Đội ngũ',
      signin: 'Đăng nhập',
      cta: 'Bắt đầu xây dựng',
    },
    badgeShort: 'Studio sản phẩm số ứng dụng AI',
    v2: {
      eyebrow: 'Studio sản phẩm số ứng dụng AI',
      h1a: 'Mọi ý tưởng',
      h1b: 'đều xứng có sản phẩm',
      h1c: 'ra mắt đúng hạn.',
      sub: 'Web app, mobile, công cụ nội bộ, hay sheet app — mô tả nhu cầu. AI dựng thiết kế, đội ngũ chúng tôi viết code. Ra mắt trong vài ngày.',
      cta1: 'Bắt đầu xây dựng',
      cta2: 'Nói chuyện với người thật',
    },
    why: {
      title: 'Dành cho tất cả — từ cá nhân đến doanh nghiệp lớn',
      sub: 'Ba lý do cá nhân, cửa hàng và doanh nghiệp đủ quy mô chọn Orivo thay vì freelancer, agency hay tự làm.',
      items: [
        { t: 'Giao trong vài ngày', d: 'Pipeline AI dựng bản đầu trong vài giờ. Kỹ sư senior hoàn thiện và bàn giao trong 5–10 ngày.', tag: 'Tốc độ' },
        { t: 'Rẻ hơn tới 80%', d: 'AI lo phần khung, layout và code lặp. Bạn chỉ trả cho phần thật sự cần con người — không trả cho việc cơ bản.', tag: 'Chi phí' },
        { t: 'Chất lượng từng pixel', d: 'Mỗi dự án có một designer và một kỹ sư senior chịu trách nhiệm. AI là công cụ, không thay thế tay nghề.', tag: 'Chất lượng' },
      ],
    },
    platforms: {
      title: 'Một studio. Mọi sản phẩm số.',
      sub: 'Từ portfolio cá nhân đến nền tảng doanh nghiệp — chúng tôi xây dựng mọi thứ số.',
      items: [
        { t: 'Web App', d: 'Ứng dụng web nhanh, responsive cho mọi quy mô — từ landing page đến SaaS đầy đủ tính năng.', icon: 'globe' },
        { t: 'Mobile App', d: 'Ứng dụng iOS & Android, native hoặc cross-platform với React Native.', icon: 'mobile' },
        { t: 'Internal Tool', d: 'Dashboard, admin panel, công cụ vận hành — giúp đội ngũ tiết kiệm hàng giờ mỗi tuần.', icon: 'cog' },
        { t: 'Sheet App', d: 'Biến Google Sheets hoặc Airtable thành ứng dụng thật với automation và workflow tùy chỉnh.', icon: 'grid' },
        { t: 'E-commerce', d: 'Cửa hàng online đầy đủ — kho hàng, thanh toán, quản lý đơn hàng — sẵn sàng bán từ ngày đầu.', icon: 'bag' },
        { t: 'Landing Page', d: 'Landing page chuyển đổi cao, lên sóng trong 5 ngày. A/B test và tối ưu SEO sẵn sàng.', icon: 'bolt' },
      ],
    },
    audience: {
      title: 'Phù hợp mọi quy mô',
      sub: 'Dù là cá nhân hay doanh nghiệp 500 người — Orivo đều phù hợp.',
      items: [
        { t: 'Cá nhân', d: 'Portfolio, side project, công cụ cá nhân. Xây ý tưởng mà không cần đội ngũ sau lưng.', icon: 'user' },
        { t: 'Cửa hàng & Shop', d: 'Online nhanh chóng. Đặt lịch, bán hàng, trang web đại diện đúng thương hiệu của bạn.', icon: 'bag' },
        { t: 'Doanh nghiệp vừa & nhỏ', d: 'App tùy chỉnh, công cụ nội bộ và website phát triển cùng doanh nghiệp.', icon: 'building' },
        { t: 'Doanh nghiệp lớn', d: 'Nền tảng quy mô lớn, tích hợp hệ thống và giải pháp cho tổ chức phức tạp.', icon: 'users' },
      ],
    },
    process: {
      title: 'Bốn giai đoạn. Minh bạch toàn bộ.',
      sub: 'Bạn biết chính xác dự án đang ở đâu — mỗi ngày, mỗi bước.',
      stages: [
        { t: 'Yêu cầu', d: 'Một cuộc gọi ngắn. Chúng tôi ghi nhận mục tiêu, đối tượng, nội dung và thương hiệu — rồi chuyển thành phạm vi rõ ràng.' },
        { t: 'Xác nhận', d: 'Nhận thiết kế click được và báo giá cố định trong 48 giờ. Duyệt, sửa, hoặc dừng — không tính phí.' },
        { t: 'Phát triển', d: 'Vòng lặp: Phân tích → Thiết kế → Phát triển → Kiểm thử → Demo — lặp lại cho đến khi bạn hài lòng.' },
        { t: 'Bàn giao', d: 'Nhận sản phẩm, source code, tài liệu và 30 ngày hỗ trợ. Thanh toán phần còn lại sau khi nghiệm thu.' },
      ],
    },
    services: {
      title: 'Mọi thứ bạn cần sau khi lên sóng',
      sub: 'Chúng tôi không biến mất sau bàn giao.',
      items: [
        { t: 'Hosting & hạ tầng', d: 'Hosting nhanh, ổn định, vừa với lưu lượng. Từ 220.000 VND / tháng.', icon: 'cloud' },
        { t: 'Bảo trì & hỗ trợ', d: 'Cập nhật, sao lưu, vá bảo mật, và người thật trên Slack. Từ 1.900.000 VND / tháng.', icon: 'wrench' },
        { t: 'Tối ưu chuyển đổi', d: 'Tinh chỉnh thiết kế và nội dung hàng tháng để tăng chuyển đổi. Từ 7.400.000 VND / tháng.', icon: 'spark' },
      ],
    },
    pricing: {
      title: 'Báo giá theo phạm vi, không theo gói.',
      sub: 'Web, mobile, công cụ hay sheet app — mỗi dự án là khác nhau. Chúng tôi xem xét yêu cầu và gửi báo giá cố định trong 48 giờ.',
      factors: [
        { label: 'Loại sản phẩm', desc: 'Web app, mobile app, công cụ nội bộ, sheet app — loại sản phẩm xác định mức giá và timeline cơ bản.' },
        { label: 'Phạm vi & tính năng', desc: 'Số màn hình, tích hợp và tính năng tùy chỉnh ảnh hưởng trực tiếp đến chi phí và thời gian.' },
        { label: 'Độ phức tạp', desc: 'Landing page đơn giản và ứng dụng mobile full-stack với auth, database sẽ được báo giá rất khác nhau.' },
      ],
      cta: 'Nhận báo giá miễn phí',
      ctaSub: 'Không cần thẻ. Không cam kết cho đến khi bạn duyệt báo giá.',
      note: 'Báo giá trong 48 giờ · Đặt cọc 50% sau khi duyệt · Thanh toán 50% còn lại khi bàn giao',
    },
    trust: { title: 'Xây trên nền tảng tốt nhất thế giới đang dùng' },
    testimonials: {
      title: 'Khách hàng pilot, con số thật',
      sub: 'Chúng tôi đã ra mắt 18 sản phẩm trong giai đoạn pilot. Đây là những gì họ nói.',
      items: [
        { q: 'Mình mô tả quán cà phê trong bữa cà phê. Sáu ngày sau có website thật nhận đơn online. Như phép thuật.', name: 'Mai Nguyễn', role: 'Chủ tiệm bánh Mai', hue: 20 },
        { q: 'Agency báo giá 150.000.000 VND cho website mà Orivo làm được với 35.000.000 VND — nhanh hơn, code sạch hơn.', name: 'Tân Lê', role: 'Co-founder, Loop Logistics', hue: 200 },
      ],
    },
    team: {
      title: 'Được xây dựng bởi người trực tiếp làm.',
      sub: 'Không qua trung gian. Bạn làm việc trực tiếp với người đã thiết kế và lập trình nên studio này.',
      members: [
        {
          name: 'Enzo Hoang',
          role: 'Founder & Full-stack Engineer',
          bio: 'Kỹ sư full-stack kiêm product designer, xây dựng sản phẩm số từ A đến Z — từ wireframe đầu tiên đến lúc deploy production. Lập Orivo để đưa chất lượng agency đến tay mọi người, nhanh hơn bao giờ hết.',
          stats: [
            { value: '3+', label: 'Năm kinh nghiệm' },
            { value: '20+', label: 'Sản phẩm đã ra mắt' },
            { value: '100%', label: 'Làm trực tiếp' },
          ],
          skills: ['React', 'TypeScript', 'Node.js', 'React Native', 'UI Design', 'AI Integration'],
        },
      ],
    },
    finalCta: {
      title: 'Sẵn sàng lên sóng?',
      sub: 'Mô tả nhu cầu — web, mobile, công cụ hay sheet app. Chúng tôi gửi lại thiết kế và báo giá cố định trong 48 giờ.',
      cta1: 'Bắt đầu xây dựng',
      note: 'Không cần thẻ. Không cam kết cho đến khi bạn duyệt thiết kế.',
    },
    footer: {
      tag: 'Sản phẩm số xây bằng AI, chất lượng do con người.',
      cols: [
        { h: 'Sản phẩm', items: ['Bảng giá', 'Quy trình', 'Mẫu dự án', 'Dịch vụ thêm'] },
        { h: 'Công ty', items: ['Giới thiệu', 'Đội ngũ', 'Tuyển dụng', 'Liên hệ'] },
        { h: 'Pháp lý', items: ['Điều khoản', 'Quyền riêng tư', 'Bảo mật'] },
      ],
      copyright: '© 2026 Orivo Studio · Sài Gòn',
    },
  },
} as const
