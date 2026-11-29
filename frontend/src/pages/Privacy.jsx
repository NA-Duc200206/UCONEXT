import React from 'react';
import LegalPageLayout from '../components/LegalPageLayout';

const Privacy = () => {
  return (
    <LegalPageLayout
      badge="Bảo mật dữ liệu"
      title="Chính sách bảo mật & An toàn dữ liệu"
      subtitle="UCONEXT cam kết tôn trọng quyền riêng tư và bảo vệ thông tin cá nhân của bạn theo các tiêu chuẩn bảo mật hiện đại."
      sections={[
        { id: 'collect', label: '1. Dữ liệu chúng tôi thu thập' },
        { id: 'usage', label: '2. Mục đích sử dụng' },
        { id: 'security', label: '3. Bảo mật phiên & Cookie' },
        { id: 'thirdparty', label: '4. Đối tác bên thứ ba' },
        { id: 'rights', label: '5. Quyền của người dùng' },
      ]}
    >
      <section id="collect" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800, marginTop: 0 }}>
          1. Thông tin chúng tôi thu thập
        </h2>
        <ul>
          <li><strong>Thông tin tài khoản:</strong> Họ tên, email, số điện thoại, ngày sinh, giới tính, ảnh đại diện và sổ địa chỉ giao hàng bạn tự nguyện cung cấp.</li>
          <li><strong>Dữ liệu giao dịch:</strong> Lịch sử đơn hàng, mã giảm giá đã áp dụng, trạng thái thanh toán (không lưu trữ số thẻ ngân hàng).</li>
          <li><strong>Tương tác mua sắm:</strong> Danh sách yêu thích, sản phẩm đã xem gần đây, đánh giá sản phẩm và phiếu hỗ trợ CSKH.</li>
        </ul>
      </section>

      <section id="usage" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          2. Mục đích sử dụng dữ liệu
        </h2>
        <p>
          Dữ liệu được dùng để xử lý đơn hàng, giao nhận, xác nhận thanh toán, phản hồi yêu cầu hỗ trợ, cá nhân hóa gợi ý sản phẩm theo danh mục yêu thích và ngăn chặn hành vi gian lận.
        </p>
      </section>

      <section id="security" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          3. Bảo mật mật khẩu, Cookie &amp; Phiên đăng nhập
        </h2>
        <p>
          Mật khẩu được băm bằng thuật toán bcrypt an toàn. Phiên làm mới sử dụng HttpOnly Cookie kết hợp cơ chế xoay vòng Refresh Token (băm SHA-256) và tự động thu hồi toàn bộ phiên cũ khi bạn đổi mật khẩu.
        </p>
      </section>

      <section id="thirdparty" style={{ marginBottom: '24px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          4. Chia sẻ với đối tác thanh toán &amp; dịch vụ
        </h2>
        <p>
          Chúng tôi chỉ truyền dữ liệu tối thiểu cần thiết tới các đối tác được ủy quyền gồm: cổng thanh toán <strong>VNPAY</strong> (xử lý giao dịch trực tuyến), <strong>Firebase/Google Auth</strong> (nếu bạn chọn đăng nhập Google) và đơn vị vận chuyển. UCONEXT tuyệt đối không bán dữ liệu khách hàng cho bên thứ ba.
        </p>
      </section>

      <section id="rights">
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          5. Quyền kiểm soát dữ liệu của bạn
        </h2>
        <p>
          Bạn có thể chủ động chỉnh sửa thông tin cá nhân, xóa lịch sử xem gần đây hoặc gửi yêu cầu hỗ trợ xóa dữ liệu bất kỳ lúc nào tại trang <strong>Tài khoản</strong> hoặc gửi phiếu tại <strong>Trung tâm hỗ trợ</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
};

export default Privacy;
