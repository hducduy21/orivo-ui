/** Strings of the admin project lifecycle actions (epic-13), merged into `i18n.ts` under `lifecycle`. */
export const lifecycleEn = {
  handoverInvoice:
    'A balance invoice of {amount} is issued to the customer and is due in {days} days.',
  handoverInvoiceUnknown:
    'If a balance remains, its invoice is issued now and is due in {days} days.',
  issue: 'Issue balance invoice',
  issueTitle: 'Issue the balance invoice',
  issueText: 'The customer is notified of the new invoice.',
  back: 'Back',
  errors: {
    INVALID_STEP: 'This action is not allowed at the current step of the project.',
    PROJECT_NOT_ACTIVE: 'The project is not active.',
    BALANCE_INVOICE_EXISTS: 'The balance invoice has already been issued.',
    PROJECT_PRICE_MISSING: 'The project has no price, so no balance invoice can be issued.',
    NO_BALANCE_DUE: 'There is no remaining balance to bill.',
    PROJECT_NOT_FOUND: 'Project not found.',
    FORBIDDEN_ACCESS: 'You do not have permission to do this.',
    generic: 'The action failed. Please try again.',
  },
}

export const lifecycleVi: typeof lifecycleEn = {
  handoverInvoice:
    'Hoá đơn số dư {amount} sẽ được phát hành cho khách hàng, hạn thanh toán sau {days} ngày.',
  handoverInvoiceUnknown:
    'Nếu còn số dư, hoá đơn sẽ được phát hành ngay, hạn thanh toán sau {days} ngày.',
  issue: 'Phát hành hoá đơn số dư',
  issueTitle: 'Phát hành hoá đơn số dư',
  issueText: 'Khách hàng sẽ được thông báo về hoá đơn mới.',
  back: 'Quay lại',
  errors: {
    INVALID_STEP: 'Không thể thực hiện thao tác này ở bước hiện tại của dự án.',
    PROJECT_NOT_ACTIVE: 'Dự án không ở trạng thái đang thực hiện.',
    BALANCE_INVOICE_EXISTS: 'Hoá đơn số dư đã được phát hành.',
    PROJECT_PRICE_MISSING: 'Dự án chưa có giá nên không thể phát hành hoá đơn số dư.',
    NO_BALANCE_DUE: 'Không còn số dư để lập hoá đơn.',
    PROJECT_NOT_FOUND: 'Không tìm thấy dự án.',
    FORBIDDEN_ACCESS: 'Bạn không có quyền thực hiện thao tác này.',
    generic: 'Thao tác thất bại. Vui lòng thử lại.',
  },
}
