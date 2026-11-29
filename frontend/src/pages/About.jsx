import React from 'react';
import { Link } from 'react-router-dom';
import LegalPageLayout from '../components/LegalPageLayout';

const About = () => {
  return (
    <LegalPageLayout
      badge="Về chúng tôi"
      title="Về UCONEXT"
      subtitle="Nền tảng thương mại điện tử đa danh mục kết nối công nghệ thông minh, thời trang, phụ kiện, mỹ phẩm chính hãng và tiện ích sống hiện đại."
      sections={[
        { id: 'mission', label: 'Sứ mệnh & Tầm nhìn' },
        { id: 'pillars', label: 'Giá trị cốt lõi' },
        { id: 'ecosystem', label: 'Hệ sinh thái sản phẩm' },
        { id: 'commitment', label: 'Cam kết khách hàng' },
      ]}
    >
      <section id="mission" style={{ marginBottom: '26px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '19px', fontWeight: 800, marginTop: 0 }}>
          1. Sứ mệnh &amp; Tầm nhìn
        </h2>
        <p>
          <strong>UCONEXT</strong> (Utilities • Connect • Trends) được xây dựng với mục tiêu mang lại trải nghiệm mua sắm trực tuyến tinh gọn, minh bạch và đáng tin cậy. Thay vì phải tìm kiếm rải rác trên nhiều cửa hàng rời rạc, khách hàng có thể tiếp cận hơn 15 nhóm ngành hàng tuyển chọn ngay trong một không gian đồng nhất.
        </p>
      </section>

      <section id="pillars" style={{ marginBottom: '26px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '19px', fontWeight: 800 }}>
          2. Ba trụ cột của UCONEXT
        </h2>
        <ul>
          <li><strong>Tuyển chọn chính hãng:</strong> Kiểm soát nguồn gốc rõ ràng, hiển thị giá bán và đánh giá thật từ khách hàng đã mua hàng.</li>
          <li><strong>Thanh toán &amp; tồn kho chuẩn xác:</strong> Hỗ trợ thanh toán khi nhận hàng (COD) và cổng thanh toán VNPAY an toàn với cơ chế tự động hoàn kho khi giao dịch gián đoạn.</li>
          <li><strong>Trợ lý mua sắm thông minh:</strong> Tích hợp công cụ gợi ý sản phẩm, so sánh thông số và tra cứu ưu đãi theo đúng nhu cầu thực tế.</li>
        </ul>
      </section>

      <section id="ecosystem" style={{ marginBottom: '26px' }}>
        <h2 style={{ color: 'var(--text-primary)', fontSize: '19px', fontWeight: 800 }}>
          3. Hệ sinh thái ngành hàng
        </h2>
        <p>
          Từ thiết bị công nghệ (Laptop, Màn hình, Âm thanh, Sạc nhanh), Thời trang &amp; Phụ kiện (Đồng hồ, Túi xách, Kính mắt) cho tới Mỹ phẩm, Nước hoa và Nhà cửa – Đời sống, toàn bộ danh mục đều được chuẩn hóa thông tin và cập nhật khuyến mại định kỳ.
        </p>
      </section>

      <section id="commitment">
        <h2 style={{ color: 'var(--text-primary)', fontSize: '19px', fontWeight: 800 }}>
          4. Cam kết dịch vụ
        </h2>
        <p>
          UCONEXT áp dụng chính sách đổi trả minh bạch trong 30 ngày, hỗ trợ tra cứu đơn hàng thời gian thực và đội ngũ Chăm sóc khách hàng sẵn sàng phản hồi từ 08:00 – 21:00 mỗi ngày.
        </p>
        <div style={{ display: 'flex', gap: '12px', marginTop: '18px', flexWrap: 'wrap' }}>
          <Link
            to="/products"
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              background: '#2454F4',
              color: '#ffffff',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Khám phá cửa hàng
          </Link>
          <Link
            to="/support"
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: '1px solid var(--glass-border)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Liên hệ hỗ trợ
          </Link>
        </div>
      </section>
    </LegalPageLayout>
  );
};

export default About;
