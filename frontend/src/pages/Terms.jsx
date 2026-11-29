import React from 'react';
import LegalPageLayout from '../components/LegalPageLayout';

const Terms = () => {
  return (
    <LegalPageLayout
      badge="Pháp lý & Thỏa thuận"
      title="Điều khoản sử dụng & Thỏa thuận người dùng"
      subtitle="Bằng việc truy cập, đăng ký tài khoản hoặc đặt hàng trên UCONEXT, bạn xác nhận đã đọc, hiểu và đồng ý tuân thủ các điều khoản dưới đây."
      sections={[
        { id: 'account', label: '1. Tài khoản người dùng' },
        { id: 'orders', label: '2. Đặt hàng & Giá bán' },
        { id: 'promotions', label: '3. Khuyến mại & Voucher' },
        { id: 'conduct', label: '4. Quy tắc sử dụng' },
        { id: 'ip', label: '5. Quyền sở hữu trí tuệ' },
        { id: 'liability', label: '6. Giới hạn trách nhiệm' },
      ]}
    >
      <section id="account" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800, marginTop: 0 }}>
          1. Tài khoản người dùng &amp; Trách nhiệm bảo mật
        </h2>
        <p>
          Người dùng phải cung cấp thông tin chính xác khi đăng ký tài khoản (email, số điện thoại, địa chỉ nhận hàng) và tự chịu trách nhiệm bảo mật mật khẩu cũng như mọi hoạt động phát sinh từ tài khoản của mình. UCONEXT có quyền tạm khóa tài khoản nếu phát hiện hành vi gian lận, giả mạo hoặc lạm dụng hệ thống.
        </p>
      </section>

      <section id="orders" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          2. Quy định đặt hàng, giá bán &amp; tồn kho
        </h2>
        <p>
          Giá sản phẩm niêm yết bằng đồng Việt Nam (VNĐ). Khi bạn xác nhận đặt hàng, hệ thống kiểm tra tồn kho và áp dụng mức giá hiệu lực tại thời điểm tạo đơn. Đối với chương trình Flash Sale có giới hạn thời gian, giá ưu đãi tự động kết thúc ngay khi đồng hồ đếm ngược về 0.
        </p>
      </section>

      <section id="promotions" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          3. Mã giảm giá (Voucher) &amp; Chương trình khuyến mại
        </h2>
        <p>
          Mỗi mã giảm giá đi kèm điều kiện giá trị đơn tối thiểu, thời hạn áp dụng và giới hạn lượt sử dụng trên mỗi tài khoản. Voucher không có giá trị quy đổi thành tiền mặt và không thể chuyển nhượng trái quy định.
        </p>
      </section>

      <section id="conduct" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          4. Quy tắc ứng xử &amp; Hành vi bị nghiêm cấm
        </h2>
        <ul>
          <li>Không đăng tải nội dung đánh giá sai sự thật, ngôn từ xúc phạm hoặc spam quảng cáo.</li>
          <li>Không can thiệp trái phép vào API, bỏ qua giới hạn tốc độ (rate limit) hoặc khai thác lỗ hổng kỹ thuật.</li>
          <li>Không tạo đơn hàng ảo nhằm chiếm giữ tồn kho hoặc trục lợi mã giảm giá.</li>
        </ul>
      </section>

      <section id="ip" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          5. Quyền sở hữu trí tuệ
        </h2>
        <p>
          Thương hiệu UCONEXT, giao diện, mã nguồn và tài liệu mô tả trên nền tảng thuộc quyền sở hữu của UCONEXT và các đối tác liên quan. Nghiêm cấm sao chép vì mục đích thương mại khi chưa có chấp thuận bằng văn bản.
        </p>
      </section>

      <section id="liability">
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          6. Thay đổi điều khoản &amp; Liên hệ
        </h2>
        <p>
          UCONEXT có thể cập nhật Điều khoản sử dụng để phù hợp với quy định pháp luật và dịch vụ mới. Mọi thắc mắc vui lòng gửi về email <strong>support@uconext.vn</strong> hoặc tổng đài <strong>1900 6868</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
};

export default Terms;
