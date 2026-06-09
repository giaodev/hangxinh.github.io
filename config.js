// ════════════════════════════════════════════════════
//  CONFIG – SỬA TẠI ĐÂY ĐỂ THAY ĐỔI THÔNG TIN
// ════════════════════════════════════════════════════

const CONFIG = {

  // ── MẬT KHẨU ──────────────────────────────────
  // Đổi chuỗi dưới đây thành mật khẩu bạn muốn
  password: "hangxinh",

  // ── THÔNG TIN TRUNG TÂM ───────────────────────
  centerName: "Tiếng Anh Cô Hằng",
  website:    "",

  // ── THÔNG TIN STK / QR ────────────────────────
  // Thêm nhiều tài khoản nếu cần, cái đầu tiên là mặc định
  payments: [
    {
      label:       "VCB – Nguyễn Văn A",
      bankName:    "VCB",
      accountNo:   "0411001058049",
      accountName: "NGUYEN VAN A",
      // Dán base64 ảnh QR vào đây (định dạng: "data:image/png;base64,...")
      // Để trống "" nếu không dùng QR
      qrImage:     ""
    },
    // Thêm tài khoản khác:
    // {
    //   label: "MB Bank",
    //   bankName: "MB",
    //   accountNo: "0987654321",
    //   accountName: "NGUYEN VAN A",
    //   qrImage: ""
    // }
  ],

  // ── NHẬN XÉT MẪU ─────────────────────────────
  // Thêm/sửa/xóa các nhận xét mẫu tại đây
  comments: [
    { cat: "Tích cực",     text: "Có tiến bộ rõ rệt trong tháng qua, cần duy trì." },
    { cat: "Tích cực",     text: "Thái độ học tập tích cực, chủ động trong lớp." },
    { cat: "Tích cực",     text: "Năng lực tốt, cần phát huy thêm kỹ năng tư duy độc lập." },
    { cat: "Cần cố gắng",  text: "Học sinh cần chú ý hơn đến bài tập về nhà." },
    { cat: "Cần cố gắng",  text: "Cần ôn lại các dạng bài cơ bản trước khi tiến đến nâng cao." },
    { cat: "Cần cố gắng",  text: "Cần rèn luyện thêm kỹ năng viết và diễn đạt." },
    { cat: "Chung",        text: "Cần tập trung vào sự tiến bộ, phẩm chất, năng lực và kỹ năng, sử dụng giọng văn tích cực, khích lệ thay vì chỉ dựa vào điểm số." },
    { cat: "Chung",        text: "Sử dụng giọng văn tích cực, khích lệ thay vì chỉ dựa vào điểm số." },
    { cat: "Xuất sắc",     text: "Học sinh xuất sắc, duy trì phong độ và tiếp tục phát huy." },
  ]

};
