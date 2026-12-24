/** Strings of the admin project lifecycle actions (epic-13), merged into `i18n.ts` under `lifecycle`. */
export const lifecycleEn = {
  handoverInvoice:
    'A balance invoice of {amount} is issued to the customer and is due in {days} days.',
  handoverInvoiceUnknown:
    'If a balance remains, its invoice is issued now and is due in {days} days.',
  issue: 'Issue balance invoice',
  issueTitle: 'Issue the balance invoice',
  issueText: 'The customer is notified of the new invoice.',
  complete: 'Complete project',
  completeTitle: 'Complete "{name}"?',
  completeText:
    'The project is marked as completed and the customer is notified. This cannot be undone.',
  ready: 'Ready to complete',
  back: 'Back',
  blocker: {
    NOT_ACTIVE: 'The project is not active.',
    NOT_AT_HANDOVER: 'The project is not at handover yet.',
    NOT_AT_BUILD: 'The project is not in development yet.',
    BALANCE_NOT_ISSUED: 'The balance invoice has not been issued yet.',
    TRANSFER_NOT_CONFIRMED: 'Confirm or return the reported transfer first.',
    INVOICES_NOT_PAID: 'All project invoices must be paid first.',
  },
  errors: {
    INVALID_STEP: 'This action is not allowed at the current step of the project.',
    PROJECT_NOT_ACTIVE: 'The project is not active.',
    INVALID_PROJECT_STATUS: "This action is not allowed in the project's current status.",
    BALANCE_INVOICE_EXISTS: 'The balance invoice has already been issued.',
    PROJECT_PRICE_MISSING: 'The project has no price, so no balance invoice can be issued.',
    NO_BALANCE_DUE: 'There is no remaining balance to bill.',
    FINAL_BALANCE_NOT_ISSUED: 'The balance invoice has not been issued yet.',
    TRANSFER_NOT_CONFIRMED: 'Confirm or return the reported transfer first.',
    PROJECT_INVOICES_NOT_PAID: 'All project invoices must be paid first.',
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
  complete: 'Hoàn thành dự án',
  completeTitle: 'Hoàn thành "{name}"?',
  completeText: 'Dự án được đánh dấu hoàn thành và khách hàng được thông báo. Không thể hoàn tác.',
  ready: 'Sẵn sàng hoàn thành',
  back: 'Quay lại',
  blocker: {
    NOT_ACTIVE: 'Dự án không ở trạng thái đang thực hiện.',
    NOT_AT_HANDOVER: 'Dự án chưa đến bước bàn giao.',
    NOT_AT_BUILD: 'Dự án chưa đến bước phát triển.',
    BALANCE_NOT_ISSUED: 'Chưa phát hành hoá đơn số dư.',
    TRANSFER_NOT_CONFIRMED: 'Cần xác nhận hoặc trả lại khoản chuyển khách đã báo trước.',
    INVOICES_NOT_PAID: 'Cần thanh toán hết hoá đơn của dự án trước.',
  },
  errors: {
    INVALID_STEP: 'Không thể thực hiện thao tác này ở bước hiện tại của dự án.',
    PROJECT_NOT_ACTIVE: 'Dự án không ở trạng thái đang thực hiện.',
    INVALID_PROJECT_STATUS: 'Không thể thực hiện thao tác này ở trạng thái hiện tại của dự án.',
    BALANCE_INVOICE_EXISTS: 'Hoá đơn số dư đã được phát hành.',
    PROJECT_PRICE_MISSING: 'Dự án chưa có giá nên không thể phát hành hoá đơn số dư.',
    NO_BALANCE_DUE: 'Không còn số dư để lập hoá đơn.',
    FINAL_BALANCE_NOT_ISSUED: 'Chưa phát hành hoá đơn số dư.',
    TRANSFER_NOT_CONFIRMED: 'Cần xác nhận hoặc trả lại khoản chuyển khách đã báo trước.',
    PROJECT_INVOICES_NOT_PAID: 'Cần thanh toán hết hoá đơn của dự án trước.',
    PROJECT_NOT_FOUND: 'Không tìm thấy dự án.',
    FORBIDDEN_ACCESS: 'Bạn không có quyền thực hiện thao tác này.',
    generic: 'Thao tác thất bại. Vui lòng thử lại.',
  },
}
