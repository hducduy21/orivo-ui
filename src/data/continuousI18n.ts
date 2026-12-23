/** Continuous development strings (US-137), merged into `i18n.ts` under `continuous`. */
export const continuousEn = {
  rateLabel: 'Rate per story point',
  ratePerPoint: '{rate} / point',
  inDevelopment: 'In development',
  value: { billed: 'Billed {amount}', outstanding: 'Unpaid {amount}' },
  complete: {
    noInvoice: 'No invoice has been issued for this project. Delivered points that are not billed now can no longer be billed.',
    noInvoiceConfirm: 'Complete the project without any invoice',
  },
  cancel: {
    body: 'This cannot be undone. Period invoices already issued stay payable. Bill the delivered points first: no invoice can be issued after cancelling. Money already paid is not refunded automatically. The customer sees this reason.',
    adminBanner: 'No further action is possible. Issued period invoices stay payable; void an invoice that should not be paid.',
    customerNote: 'Invoices already issued stay payable.',
  },
  billingRule:
    'No total price and no deposit. Delivered story points are invoiced per period at this rate, and each invoice is due in 7 days.',
  modelHint:
    'Fixed Price: one price for the whole project. Continuous development: pay for delivered story points, period by period.',
  terms:
    'Once the team has reviewed your project, you will be asked to confirm a rate per story point.',
  priceStatus: {
    ESTIMATING: 'Our team is preparing the rate per story point for this project.',
    WAITING_CONFIRMATION: 'Please review the rate per story point below.',
    CONFIRMED: 'Rate confirmed.',
    RE_ESTIMATE: 'Orivo is preparing a new rate.',
  },
  banner: {
    title: 'Rate ready: {rate} per story point',
  },
  confirmDialog:
    'Confirm {rate} per story point? The rate can no longer be changed. No deposit is due.',
  reEstimateDialog: 'Ask the team to review the rate per story point?',
  admin: {
    inputLabel: 'Rate per story point',
    send: 'Send rate',
    update: 'Update rate',
    note: 'The customer is asked to confirm the rate. No total price, development time or deposit.',
  },
  sign: {
    successNext:
      'Next, Orivo countersigns. No deposit is due: delivered story points are invoiced per period.',
  },
  errors: {
    POINT_RATE_CHANGED: 'The rate is now {rate} per point. Please review it again.',
    POINT_RATE_CHANGED_NO_RATE: 'The rate per point has changed, please review it again.',
    WRONG_CONTRACT_MODEL: 'This action is not available for the cooperation model of the project.',
    CONTRACT_TYPE_NOT_CHANGEABLE:
      'The cooperation model can only be changed during requirement analysis.',
    PRICE_NOT_POSITIVE: 'Enter a rate greater than 0.',
    PRICE_OUT_OF_RANGE: 'The rate must not exceed 999.999,99.',
    PRICE_DECIMALS_NOT_ALLOWED: 'A VND rate is a whole number; a USD rate has at most 2 decimals.',
    PRICE_ALREADY_CONFIRMED: 'The customer has already confirmed the rate.',
    INVALID_STEP: "This action is not allowed at the project's current step.",
  },
}

export const continuousVi: typeof continuousEn = {
  rateLabel: 'Đơn giá mỗi story point',
  ratePerPoint: '{rate} / point',
  inDevelopment: 'Đang phát triển',
  value: { billed: 'Đã xuất hóa đơn {amount}', outstanding: 'Chưa thanh toán {amount}' },
  complete: {
    noInvoice: 'Dự án chưa có hóa đơn nào. Story point đã bàn giao mà chưa xuất hóa đơn sẽ không thể xuất sau đó.',
    noInvoiceConfirm: 'Hoàn thành dự án khi chưa có hóa đơn',
  },
  cancel: {
    body: 'Không thể hoàn tác. Hóa đơn theo kỳ đã phát hành vẫn phải thanh toán. Hãy xuất hóa đơn cho story point đã bàn giao trước: sau khi huỷ sẽ không xuất được hóa đơn. Tiền đã thanh toán không được hoàn tự động. Khách hàng sẽ thấy lý do này.',
    adminBanner: 'Không còn thao tác nào. Hóa đơn theo kỳ đã phát hành vẫn thanh toán được; hãy huỷ hóa đơn không cần thu.',
    customerNote: 'Hóa đơn đã phát hành vẫn cần thanh toán.',
  },
  billingRule:
    'Không có tổng giá và không đặt cọc. Số story point đã bàn giao được xuất hóa đơn theo từng kỳ với đơn giá này, mỗi hóa đơn có hạn 7 ngày.',
  modelHint:
    'Trọn gói: một giá cho toàn bộ dự án. Phát triển liên tục: trả theo story point đã bàn giao, từng kỳ.',
  terms: 'Sau khi xem xét dự án, đội ngũ sẽ gửi đơn giá mỗi story point để bạn xác nhận.',
  priceStatus: {
    ESTIMATING: 'Đội ngũ đang chuẩn bị đơn giá mỗi story point cho dự án này.',
    WAITING_CONFIRMATION: 'Vui lòng xem xét đơn giá mỗi story point bên dưới.',
    CONFIRMED: 'Đã xác nhận đơn giá.',
    RE_ESTIMATE: 'Orivo đang chuẩn bị đơn giá mới.',
  },
  banner: {
    title: 'Đơn giá đã sẵn sàng: {rate} mỗi story point',
  },
  confirmDialog:
    'Xác nhận {rate} mỗi story point? Đơn giá sẽ không thể thay đổi. Không cần đặt cọc.',
  reEstimateDialog: 'Yêu cầu đội ngũ xem lại đơn giá mỗi story point?',
  admin: {
    inputLabel: 'Đơn giá mỗi story point',
    send: 'Gửi đơn giá',
    update: 'Cập nhật đơn giá',
    note: 'Khách hàng được yêu cầu xác nhận đơn giá. Không có tổng giá, thời gian phát triển hay đặt cọc.',
  },
  sign: {
    successNext:
      'Tiếp theo Orivo sẽ ký đối ứng. Không cần đặt cọc: story point đã bàn giao được xuất hóa đơn theo từng kỳ.',
  },
  errors: {
    POINT_RATE_CHANGED: 'Đơn giá hiện là {rate} mỗi point. Vui lòng xem lại.',
    POINT_RATE_CHANGED_NO_RATE: 'Đơn giá mỗi point đã thay đổi, vui lòng xem lại.',
    WRONG_CONTRACT_MODEL: 'Thao tác này không áp dụng cho hình thức hợp tác của dự án.',
    CONTRACT_TYPE_NOT_CHANGEABLE: 'Chỉ được đổi hình thức hợp tác ở bước phân tích yêu cầu.',
    PRICE_NOT_POSITIVE: 'Nhập đơn giá lớn hơn 0.',
    PRICE_OUT_OF_RANGE: 'Đơn giá không được vượt quá 999.999,99.',
    PRICE_DECIMALS_NOT_ALLOWED: 'Đơn giá VND là số nguyên; đơn giá USD tối đa 2 chữ số thập phân.',
    PRICE_ALREADY_CONFIRMED: 'Khách hàng đã xác nhận đơn giá.',
    INVALID_STEP: 'Không thể thực hiện thao tác này ở bước hiện tại của dự án.',
  },
}
