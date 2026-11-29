import React from 'react';
import LegalPageLayout from '../components/LegalPageLayout';

const Policies = () => {
  return (
    <LegalPageLayout
      badge="Chính sách mua hàng"
      title="Chính sách vận chuyển, thanh toán & đổi trả"
      subtitle="Thông tin minh bạch về giao hàng toàn quốc, phương thức thanh toán COD/VNPAY và cam kết đổi trả trong 30 ngày của UCONEXT."
      sections={[
        { id: 'shipping', label: '1. Chính sách vận chuyển' },
        { id: 'payment', label: '2. Phương thức thanh toán' },
        { id: 'returns', label: '3. Đổi trả & Hoàn tiền 30 ngày' },
      ]}
    >
      <section id="shipping" style={{ marginBottom: '26px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800, marginTop: 0 }}>
          1. Chính sách vận chuyển toàn quốc
        </h2>
        <ul>
          <li><strong>Thời gian xử lý:</strong> Đơn hàng xác nhận trước 16:00 sẽ được bàn giao đơn vị vận chuyển ngay trong ngày.</li>
          <li><strong>Thời gian giao hàng dự kiến:</strong> 1–2 ngày làm việc tại nội thành TP.HCM &amp; Hà Nội; 2–4 ngày làm việc tại các tỉnh thành khác.</li>
          <li><strong>Kiểm tra khi nhận hàng:</strong> Khách hàng được kiểm tra ngoại quan hộp hàng và đúng mẫu mã trước khi ký nhận.</li>
        </ul>
      </section>

      <section id="payment" style={{ marginBottom: '26px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          2. Phương thức thanh toán an toàn
        </h2>
        <ul>
          <li><strong>Thanh toán khi nhận hàng (COD):</strong> Thanh toán trực tiếp bằng tiền mặt hoặc chuyển khoản cho nhân viên giao hàng khi nhận kiện hàng.</li>
          <li><strong>Cổng thanh toán VNPAY:</strong> Hỗ trợ thẻ ATM nội địa, thẻ quốc tế Visa/Mastercard và QR Pay với xác thực chữ ký điện tử bảo mật. Nếu giao dịch bị hủy giữa chừng, giỏ hàng sẽ tự động được khôi phục nguyên vẹn.</li>
        </ul>
      </section>

      <section id="returns">
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
          3. Chính sách đổi trả &amp; hoàn tiền trong 30 ngày
        </h2>
        <p>
          Trong vòng <strong>30 ngày</strong> kể từ khi đơn hàng ở trạng thái Đã giao, bạn có thể gửi yêu cầu hoàn tiền trực tiếp tại mục <strong>Đơn hàng của tôi</strong> hoặc mở phiếu hỗ trợ tại <strong>Trung tâm CSKH</strong> nếu sản phẩm gặp lỗi kỹ thuật, giao sai mẫu hoặc hư hại trong quá trình vận chuyển.
        </p>
        <p>
          Điều kiện áp dụng: sản phẩm còn đầy đủ phụ kiện, tem niêm phong/hộp gốc và chưa có dấu hiệu tác động vật lý từ người sử dụng. Tiền hoàn sẽ được xử lý về tài khoản ngân hàng trong 3–5 ngày làm việc sau khi xác nhận hoàn tất.
        </p>
      </section>
    </LegalPageLayout>
  );
};

export default Policies;
