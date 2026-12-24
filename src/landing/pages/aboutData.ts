import type { Lang } from '../../data/copy'

export interface AboutCopy {
  story: {
    eyebrow: string
    title: string
    paragraphs: [string, string]
    compareLabel: string
    traditional: string
    chain: string[]
    problems: string[]
    agents: string[]
    parallel: string
    closing: string
  }
  mission: { eyebrow: string; highlight: string; rest: string }
  values: { eyebrow: string; items: { t: string; d: string }[] }
  cta: { sub: string; button: string }
}

export const ABOUT_COPY: Record<Lang, AboutCopy> = {
  vi: {
    story: {
      eyebrow: 'Câu chuyện',
      title: 'Chuyện gì xảy ra khi một công ty phần mềm vận hành hoàn toàn bằng AI?',
      paragraphs: [
        'Trong mô hình truyền thống, một ý tưởng phải đi qua rất nhiều tầng nấc con người: từ quản lý dự án, phân tích nghiệp vụ, thiết kế, lập trình viên cho đến đội ngũ kiểm thử. Mỗi lần chuyển giao là một lần chậm trễ, phát sinh hiểu nhầm và đội chi phí.',
        'Tại Orivo, chúng tôi không gắn AI vào một quy trình cũ — chúng tôi xây dựng lại toàn bộ bộ máy vận hành bằng AI Agent ngay từ ngày đầu.',
      ],
      compareLabel:
        'So sánh: mô hình truyền thống chuyển giao qua 5 tầng người, Orivo dùng các AI Agent phối hợp song song',
      traditional: 'Mô hình truyền thống',
      chain: ['Quản lý dự án', 'Phân tích nghiệp vụ', 'Thiết kế', 'Lập trình viên', 'Kiểm thử'],
      problems: ['Chậm trễ', 'Hiểu nhầm', 'Đội chi phí'],
      agents: ['Điều phối', 'Nghiệp vụ', 'Kiến trúc', 'Lập trình', 'Kiểm thử E2E', 'Triển khai'],
      parallel: 'Phối hợp song song, không chờ chuyển giao',
      closing:
        'Vận hành hoàn toàn bằng AI giúp Orivo loại bỏ sự cồng kềnh, cắt giảm tối đa thời gian chờ đợi và chi phí thừa. Đứng sau toàn bộ dây chuyền tự động đó là những kỹ sư thật — những người đặt ra tiêu chuẩn kiến trúc, kiểm soát chất lượng cuối cùng và trực tiếp đứng tên chịu trách nhiệm pháp lý cho sản phẩm của bạn.',
    },
    mission: {
      eyebrow: 'Sứ mệnh',
      highlight: 'bình dân hóa quy trình phát triển phần mềm chất lượng cao',
      rest: ' — giúp các Startup và doanh nghiệp vừa và nhỏ sở hữu những sản phẩm công nghệ chuẩn mực, dễ mở rộng với chi phí hợp lý và thời gian ngắn nhất, dưới sự đảm bảo minh bạch từ con người.',
    },
    values: {
      eyebrow: 'Giá trị cốt lõi',
      items: [
        {
          t: 'Tốc độ có kỷ luật',
          d: 'Ứng dụng AI Agent để rút ngắn thời gian và tối ưu chi phí, nhưng luôn đi qua quy trình kiểm thử End-to-End (E2E) nghiêm ngặt.',
        },
        {
          t: 'Xây để dùng lâu dài',
          d: 'Mã nguồn sạch, kiến trúc rõ ràng để sản phẩm sẵn sàng mở rộng khi doanh nghiệp của bạn phát triển.',
        },
        {
          t: 'Con người chịu trách nhiệm',
          d: 'Công nghệ hỗ trợ sản xuất, nhưng con người chịu trách nhiệm trước khách hàng bằng hợp đồng, cam kết bảo hành và bàn giao đầy đủ quyền sở hữu mã nguồn.',
        },
      ],
    },
    cta: {
      sub: 'Chọn loại sản phẩm, mô tả vài dòng, nhận báo giá cố định trong 48 giờ.',
      button: 'Bắt đầu dự án →',
    },
  },
  en: {
    story: {
      eyebrow: 'Our story',
      title: 'What happens when a software company runs entirely on AI?',
      paragraphs: [
        'In the traditional model, an idea has to pass through many layers of people: project management, business analysis, design, developers and then the testing team. Every handoff means a delay, a chance of misunderstanding and extra cost.',
        'At Orivo we do not bolt AI onto an old process — we rebuilt the whole operation around AI agents from day one.',
      ],
      compareLabel:
        'Comparison: the traditional model hands off across 5 layers of people, Orivo uses AI agents working in parallel',
      traditional: 'Traditional model',
      chain: ['Project management', 'Business analysis', 'Design', 'Developers', 'Testing'],
      problems: ['Delays', 'Misunderstandings', 'Rising cost'],
      agents: ['Orchestration', 'Analysis', 'Architecture', 'Coding', 'E2E testing', 'Deployment'],
      parallel: 'Working in parallel, no waiting on handoffs',
      closing:
        'Running entirely on AI lets Orivo remove the bulk and cut waiting time and wasted cost to a minimum. Behind that whole automated line are real engineers — the people who set the architecture standards, do the final quality control and put their names to the legal responsibility for your product.',
    },
    mission: {
      eyebrow: 'Mission',
      highlight: 'making high-quality software development affordable',
      rest: ' — helping startups and small and medium businesses own solid, scalable technology products at a reasonable cost and in the shortest time, with transparent accountability from people.',
    },
    values: {
      eyebrow: 'Core values',
      items: [
        {
          t: 'Disciplined speed',
          d: 'We use AI agents to shorten timelines and optimise cost, but always through a strict end-to-end (E2E) testing process.',
        },
        {
          t: 'Built to last',
          d: 'Clean source code and clear architecture, so your product is ready to scale as your business grows.',
        },
        {
          t: 'People are accountable',
          d: 'Technology helps produce it, but people answer to the customer with a contract, a warranty commitment and full handover of source code ownership.',
        },
      ],
    },
    cta: {
      sub: 'Pick a product type, describe it in a few lines, get a fixed quote within 48 hours.',
      button: 'Start a project →',
    },
  },
}
