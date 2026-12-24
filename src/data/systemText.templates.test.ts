import { describe, expect, it } from 'vitest'
import { makeT } from './i18n'
import { activityText } from './systemText'

const vi = makeT('vi')
const en = makeT('en')

const CR_EVENTS = [
  ['created', 'Đã tạo CR-01'],
  ['analysis started', 'Đã bắt đầu phân tích CR-01'],
  ['price sent', 'Đã gửi báo giá CR-01'],
  ['price confirmed', 'Đã xác nhận giá CR-01'],
  ['re-estimate requested', 'Đã yêu cầu báo giá lại CR-01'],
  ['appendix generated', 'Đã tạo phụ lục CR-01'],
  ['identity verified by Orivo', 'Orivo đã xác minh danh tính cho CR-01'],
  ['appendix signed by customer', 'Khách hàng đã ký phụ lục CR-01'],
  ['appendix signed by Orivo', 'Orivo đã ký phụ lục CR-01'],
  ['moved to handover', 'CR-01 đã chuyển sang bàn giao'],
  ['completed', 'Đã hoàn thành CR-01'],
  ['rejected', 'CR-01 đã bị từ chối'],
  ['withdrawn by customer', 'Khách hàng đã rút CR-01'],
  ['cancelled by Orivo', 'Orivo đã huỷ CR-01'],
]

const INV = 'INV-2026-0001 (CR-01)'

/** Every template of `system-designs/activity-texts.md`: stored text, vi, en (when it differs). */
const CASES: [string, string, string?][] = [
  // Current templates: project, price, progress
  ['Project created', 'Đã tạo dự án'],
  ['Project links updated', 'Đã cập nhật liên kết dự án'],
  ['Project details updated', 'Đã cập nhật thông tin dự án'],
  ['1 reference file(s) added', 'Đã thêm 1 tệp tham khảo'],
  ['3 reference file(s) added', 'Đã thêm 3 tệp tham khảo'],
  ['Lead assigned: QA $& {n} Admin', 'Đã phân công người phụ trách: QA $& {n} Admin'],
  ['Stage advanced to Confirmation', 'Dự án đã chuyển sang giai đoạn Xác nhận', 'Stage advanced to Confirm'],
  ['Stage advanced to Build', 'Dự án đã chuyển sang giai đoạn Phát triển'],
  ['Stage advanced to Handover', 'Dự án đã chuyển sang giai đoạn Bàn giao'],
  ['Progress data uploaded', 'Đã tải lên dữ liệu tiến độ'],
  ['Project completed', 'Đã hoàn thành dự án'],
  ['Project paused', 'Đã tạm dừng dự án'],
  ['Project resumed', 'Đã tiếp tục dự án'],
  ['Project cancelled', 'Đã huỷ dự án'],
  ['Estimated the project cost at VND 50,000,000 with 30 development days', 'Đã báo giá dự án 50.000.000 VND với 30 ngày phát triển'],
  ['Revised the project cost estimate to USD 2,000.00 with 1 development days', 'Đã điều chỉnh báo giá dự án thành 2.000,00 USD với 1 ngày phát triển', 'Revised the project cost estimate to USD 2,000.00 with 1 development day'],
  ['Confirmed the price estimate of USD 2,000.00', 'Đã xác nhận báo giá 2.000,00 USD'],
  ['Requested a re-estimate of the price USD 2,000.00', 'Đã yêu cầu báo giá lại (giá 2.000,00 USD)'],
  ['Proposed a rate of VND 52,000 per story point', 'Đã đề xuất đơn giá 52.000 VND mỗi story point'],
  ['Revised the rate to USD 2.50 per story point', 'Đã điều chỉnh đơn giá thành 2,50 USD mỗi story point'],
  ['Confirmed the rate of USD 2.50 per story point', 'Đã xác nhận đơn giá 2,50 USD mỗi story point'],
  ['Requested a re-estimate of the rate of USD 3.00 per story point', 'Đã yêu cầu báo lại đơn giá 3,00 USD mỗi story point'],
  // Contract signing
  ['Signer information submitted', 'Đã gửi thông tin người ký'],
  ['Identity verified by Orivo', 'Orivo đã xác minh danh tính'],
  ['Customer signed the contract', 'Khách hàng đã ký hợp đồng'],
  ['Orivo signed the contract', 'Orivo đã ký hợp đồng'],
  // Invoices and payments
  ['Balance invoice INV-2026-0001 issued', 'Đã xuất hoá đơn thanh toán phần còn lại INV-2026-0001'],
  ['Period invoice INV-2026-0001 issued for 13 story points', 'Đã xuất hoá đơn kỳ INV-2026-0001 cho 13 story point'],
  ['Period invoice INV-2026-0001 issued for 1 story points', 'Đã xuất hoá đơn kỳ INV-2026-0001 cho 1 story point', 'Period invoice INV-2026-0001 issued for 1 story point'],
  ['Invoice INV-2026-0001 voided', 'Đã huỷ hoá đơn INV-2026-0001'],
  [`SWIFT transfer reported for invoice ${INV}`, `Đã báo chuyển khoản SWIFT cho hoá đơn ${INV}`],
  [`SWIFT transfer confirmed for invoice ${INV}`, `Đã xác nhận chuyển khoản SWIFT cho hoá đơn ${INV}`],
  [`SWIFT transfer confirmed for invoice ${INV} after the invoice was cancelled`, `Đã xác nhận chuyển khoản SWIFT cho hoá đơn ${INV} sau khi hoá đơn bị huỷ`],
  [`SWIFT transfer not received for invoice ${INV}`, `Chưa nhận được chuyển khoản SWIFT cho hoá đơn ${INV}`],
  [`Payment marked as paid outside the app for invoice ${INV}`, `Đã đánh dấu thanh toán ngoài ứng dụng cho hoá đơn ${INV}`],
  [`Invoice ${INV} paid via PayOS QR`, `Hoá đơn ${INV} đã được thanh toán qua PayOS QR`],
  [`Invoice ${INV} paid via PayOS QR after the invoice was cancelled`, `Hoá đơn ${INV} đã được thanh toán qua PayOS QR sau khi hoá đơn bị huỷ`],
  // Change Requests
  ...CR_EVENTS.map(([event, text]): [string, string] => [`CR-01 ${event}`, text]),
  // Retired formats
  ['Stage advanced to REQUIREMENTS', 'Dự án đã chuyển sang giai đoạn Yêu cầu', 'Stage advanced to Requirements'],
  ['Stage advanced to CONFIRM', 'Dự án đã chuyển sang giai đoạn Xác nhận', 'Stage advanced to Confirm'],
  ['Stage advanced to SIGN_OFF', 'Dự án đã chuyển sang giai đoạn Xác nhận', 'Stage advanced to Confirm'],
  ['Stage advanced to BUILD', 'Dự án đã chuyển sang giai đoạn Phát triển', 'Stage advanced to Build'],
  ['Stage advanced to HANDOVER', 'Dự án đã chuyển sang giai đoạn Bàn giao', 'Stage advanced to Handover'],
  ['Stage advanced to DESIGN', 'Dự án đã chuyển sang giai đoạn Thiết kế', 'Stage advanced to Design'],
  ['Estimated the project cost at 50.000.000 VND with 30 development days', 'Đã báo giá dự án 50.000.000 VND với 30 ngày phát triển', 'Estimated the project cost at VND 50,000,000 with 30 development days'],
  ['Revised the project cost estimate to 2.000,00 USD with 30 development days', 'Đã điều chỉnh báo giá dự án thành 2.000,00 USD với 30 ngày phát triển', 'Revised the project cost estimate to USD 2,000.00 with 30 development days'],
  ['Estimated the project cost at 2.000,00 USD', 'Đã báo giá dự án 2.000,00 USD', 'Estimated the project cost at USD 2,000.00'],
  ['Revised the project cost estimate to 2.000,00 USD', 'Đã điều chỉnh báo giá dự án thành 2.000,00 USD', 'Revised the project cost estimate to USD 2,000.00'],
  ['Estimated the project cost at 50000000', 'Đã báo giá dự án 50.000.000', 'Estimated the project cost at 50,000,000'],
  ['Revised the project cost estimate to 2000.50', 'Đã điều chỉnh báo giá dự án thành 2.000,5', 'Revised the project cost estimate to 2,000.5'],
  ['Price set to 50000000.00', 'Đã đặt giá 50.000.000', 'Price set to 50,000,000'],
  ['Confirmed the price estimate of 50.000.000 VND', 'Đã xác nhận báo giá 50.000.000 VND', 'Confirmed the price estimate of VND 50,000,000'],
  ['Requested a re-estimate of the price 2.000,00 USD', 'Đã yêu cầu báo giá lại (giá 2.000,00 USD)', 'Requested a re-estimate of the price USD 2,000.00'],
  ['Confirmed the price estimate of 2000', 'Đã xác nhận báo giá 2.000', 'Confirmed the price estimate of 2,000'],
  ['Requested a re-estimate of the price 2000', 'Đã yêu cầu báo giá lại (giá 2.000)', 'Requested a re-estimate of the price 2,000'],
  ['Proposed a rate of 52.000 VND per story point', 'Đã đề xuất đơn giá 52.000 VND mỗi story point', 'Proposed a rate of VND 52,000 per story point'],
  ['Revised the rate to 2,50 USD per story point', 'Đã điều chỉnh đơn giá thành 2,50 USD mỗi story point', 'Revised the rate to USD 2.50 per story point'],
  ['Confirmed the rate of 2,50 USD per story point', 'Đã xác nhận đơn giá 2,50 USD mỗi story point', 'Confirmed the rate of USD 2.50 per story point'],
  ['Requested a re-estimate of the rate of 3,00 USD per story point', 'Đã yêu cầu báo lại đơn giá 3,00 USD mỗi story point', 'Requested a re-estimate of the rate of USD 3.00 per story point'],
  [`Invoice ${INV} paid via PayOS QR after the project was cancelled`, `Hoá đơn ${INV} đã được thanh toán qua PayOS QR sau khi hoá đơn bị huỷ`, `Invoice ${INV} paid via PayOS QR after the invoice was cancelled`],
  [`SWIFT transfer confirmed for invoice ${INV} after the project was cancelled`, `Đã xác nhận chuyển khoản SWIFT cho hoá đơn ${INV} sau khi hoá đơn bị huỷ`, `SWIFT transfer confirmed for invoice ${INV} after the invoice was cancelled`],
  [`Payment confirmed for invoice ${INV}`, `Đã xác nhận thanh toán cho hoá đơn ${INV}`],
  ['Invoice INV-2026-0001 paid', 'Hoá đơn INV-2026-0001 đã được thanh toán'],
  ['Customer requested identity verification', 'Khách hàng đã yêu cầu xác minh danh tính'],
  ['FIS signed the contract', 'Orivo đã ký hợp đồng', 'Orivo signed the contract'],
  ['Identity verified by FIS', 'Orivo đã xác minh danh tính', 'Identity verified by Orivo'],
  ['CR-01 identity verified by FIS', 'Orivo đã xác minh danh tính cho CR-01', 'CR-01 identity verified by Orivo'],
  ['CR-01 appendix signed by FIS', 'Orivo đã ký phụ lục CR-01', 'CR-01 appendix signed by Orivo'],
  ['Proposal v2 uploaded', 'Đã tải lên đề xuất v2'],
  ['Proposal v2 approved', 'Đề xuất v2 đã được duyệt'],
  ['Proposal v2 revision requested', 'Đã yêu cầu chỉnh sửa đề xuất v2'],
]

describe('server activity templates (BUG-162, BUG-166)', () => {
  it.each(CASES)('%s', (stored, viText, enText) => {
    expect(activityText(stored, vi)).toBe(viText)
    expect(activityText(stored, en)).toBe(enText ?? stored)
  })

  it('uses the project currency for amounts stored without one', () => {
    expect(activityText('Price set to 2000', vi, 'USD')).toBe('Đã đặt giá 2.000,00 USD')
    expect(activityText('Price set to 2000', en, 'USD')).toBe('Price set to USD 2,000.00')
  })

  it('shows unknown text as stored', () => {
    expect(activityText('Something else', vi)).toBe('Something else')
  })
})
