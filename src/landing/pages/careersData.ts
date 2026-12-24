import type { Lang } from '../../data/copy'

export interface JobOpening {
  id: string
  title: string
}

/** Static and empty on purpose: a later story can feed this from an API. */
export const OPEN_POSITIONS: JobOpening[] = []

export interface CareersCopy {
  eyebrow: string
  title: string
  text: string
  button: string
  openTitle: string
  emptyTitle: string
  emptyText: string
}

export const CAREERS_COPY: Record<Lang, CareersCopy> = {
  vi: {
    eyebrow: 'Tuyển dụng',
    title: 'Cùng giữ tay lái cho đội AI agent',
    text: 'Chúng tôi tìm kỹ sư muốn dẫn dắt AI agent thay vì cạnh tranh với chúng.',
    button: 'Xem vị trí đang tuyển →',
    openTitle: 'Vị trí đang tuyển',
    emptyTitle: 'Hiện chưa có vị trí nào đang mở',
    emptyText:
      'Nếu bạn thấy mình phù hợp, hãy gửi CV cho chúng tôi. Kênh nhận hồ sơ sẽ được công bố ngay tại trang này khi sẵn sàng.',
  },
  en: {
    eyebrow: 'Careers',
    title: 'Help steer a team of AI agents',
    text: 'We are looking for engineers who want to lead AI agents rather than compete with them.',
    button: 'See open positions →',
    openTitle: 'Open positions',
    emptyTitle: 'No open positions yet',
    emptyText:
      'If you think you would be a good fit, send us your CV. How to submit it will be announced on this page when ready.',
  },
}
