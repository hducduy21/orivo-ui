/** Strings of project cancel (US-125), merged into `i18n.ts` under `projectCancel`. */
export const projectCancelEn = {
  action: 'Cancel project',
  title: 'Cancel "{name}"?',
  body: 'This cannot be undone. Unpaid invoices are cancelled. Money already paid is not refunded automatically. The customer sees this reason.',
  bannerTitle: 'Project cancelled',
  bannerDate: 'Cancelled on {date}',
  adminBanner:
    'No further action is possible. Unpaid invoices are cancelled; refunds are handled by hand.',
  invoiceCancelled: 'This invoice has been cancelled and cannot be paid.',
  unconfirmed:
    'Reported transfers not yet confirmed: {n}. Their invoices are cancelled too. If the money arrives, mark it as received and refund it.',
  unconfirmedLoading: 'Checking for unconfirmed transfers…',
  unconfirmedError: 'Could not check for unconfirmed transfers. Check the invoices before cancelling.',
}

export const projectCancelVi: typeof projectCancelEn = {
  action: 'Huỷ dự án',
  title: 'Huỷ dự án "{name}"?',
  body: 'Không thể hoàn tác. Hoá đơn chưa thanh toán sẽ bị huỷ. Tiền đã thanh toán không được hoàn tự động. Khách hàng sẽ thấy lý do này.',
  bannerTitle: 'Dự án đã huỷ',
  bannerDate: 'Huỷ ngày {date}',
  adminBanner:
    'Không còn thao tác nào. Hoá đơn chưa thanh toán đã bị huỷ; việc hoàn tiền được xử lý thủ công.',
  invoiceCancelled: 'Hoá đơn này đã bị huỷ và không thể thanh toán.',
  unconfirmed:
    'Khoản chuyển khách đã báo chưa được xác nhận: {n}. Hoá đơn của các khoản này cũng bị huỷ. Nếu tiền vào tài khoản, hãy đánh dấu đã nhận và hoàn tiền.',
  unconfirmedLoading: 'Đang kiểm tra các khoản chuyển chưa xác nhận…',
  unconfirmedError: 'Không kiểm tra được các khoản chuyển chưa xác nhận. Hãy xem hoá đơn trước khi huỷ.',
}
