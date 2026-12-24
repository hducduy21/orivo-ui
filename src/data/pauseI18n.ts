/** Strings of project pause/resume (US-124), merged into `i18n.ts` under `pause`. */
export const pauseEn = {
  pause: 'Pause project',
  resume: 'Resume project',
  pauseTitle: 'Pause "{name}"?',
  resumeTitle: 'Resume "{name}"?',
  pauseBody:
    'Nothing advances while the project is paused. Issued invoices can still be paid. The customer sees this reason.',
  resumeBody: 'The project continues at the same step. The customer sees this reason.',
  reason: 'Reason',
  reasonRequired: 'Enter a reason.',
  reasonTooLong: 'The reason can have at most 1000 characters.',
  back: 'Back',
  working: 'Working…',
  bannerTitle: 'Project paused',
  bannerDate: 'Paused on {date}',
  adminBanner: 'Workflow actions are unavailable until the project is resumed.',
  customerBanner:
    'Signing, price decisions and change requests are on hold. Issued invoices can still be paid.',
  goToPayments: 'Go to payments',
  crNote: 'The project is paused. This change request is read-only until it is resumed.',
  crCreate: 'Change requests cannot be created while the project is paused.',
  progressNote: 'The project is paused. Progress cannot be uploaded.',
  errorPaused: 'The project is paused. This action is not available until it is resumed.',
}

export const pauseVi: typeof pauseEn = {
  pause: 'Tạm dừng dự án',
  resume: 'Tiếp tục dự án',
  pauseTitle: 'Tạm dừng "{name}"?',
  resumeTitle: 'Tiếp tục "{name}"?',
  pauseBody:
    'Dự án không chuyển bước trong khi tạm dừng. Hoá đơn đã phát hành vẫn thanh toán được. Khách hàng sẽ thấy lý do này.',
  resumeBody: 'Dự án tiếp tục ở đúng bước đang dừng. Khách hàng sẽ thấy lý do này.',
  reason: 'Lý do',
  reasonRequired: 'Nhập lý do.',
  reasonTooLong: 'Lý do tối đa 1000 ký tự.',
  back: 'Quay lại',
  working: 'Đang xử lý…',
  bannerTitle: 'Dự án đang tạm dừng',
  bannerDate: 'Tạm dừng ngày {date}',
  adminBanner: 'Không thể thực hiện thao tác quy trình cho đến khi dự án được tiếp tục.',
  customerBanner:
    'Việc ký, quyết định giá và yêu cầu thay đổi đang tạm hoãn. Hoá đơn đã phát hành vẫn thanh toán được.',
  goToPayments: 'Đến trang thanh toán',
  crNote:
    'Dự án đang tạm dừng. Yêu cầu thay đổi này chỉ còn để xem cho đến khi dự án được tiếp tục.',
  crCreate: 'Không thể tạo yêu cầu thay đổi khi dự án đang tạm dừng.',
  progressNote: 'Dự án đang tạm dừng. Không thể tải tiến độ lên.',
  errorPaused: 'Dự án đang tạm dừng. Chưa thể thực hiện thao tác này.',
}
