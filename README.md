# Tiếng Anh Cô Thùy (bản demo)

Website ôn tập tiếng Anh theo bộ sách Global Success.

Website tĩnh, không cần build: mở `index.html` trong trình duyệt là chạy.

## Đăng nhập học sinh

Khi `js/firebase-config.js` có `apiKey`, mỗi học sinh phải đăng nhập bằng tài khoản cô giáo cấp mới vào học được. Tiến độ và điểm lưu trên Firebase (Firestore, `hocsinh/<tên đăng nhập>`). Cô giáo tạo tài khoản và xem điểm ở `quan-ly.html`.

Để trống `apiKey` thì web chạy không cần đăng nhập (chế độ demo, tiến độ chỉ lưu trên máy).

Cách cài Firebase và đưa web lên mạng: xem [HUONG-DAN-FIREBASE.md](HUONG-DAN-FIREBASE.md).

## Cấu trúc

- `index.html`: khung trang, nạp dữ liệu rồi tới `js/app.js`
- `css/style.css`: giao diện (sáng/tối)
- `js/app.js`: điều hướng (`#lop-6`, `#lop-6-unit-3`), thẻ từ, bài tập 4 cấp độ, ngữ pháp
- `data/grades.js`: danh mục lớp 3–12 (số Unit, màu)
- `data/gradeN.js`: nội dung từng lớp
- `data/bank/gN.js`: ngân hàng bài tập, đề kiểm tra (tải khi cần)
- `js/firebase-config.js`: cấu hình Firebase (để trống = chế độ demo)
- `js/auth.js`, `js/firebase.js`: đăng nhập học sinh, đồng bộ tiến độ
- `quan-ly.html`, `js/quanly.js`: trang quản lý của cô giáo
- `firestore.rules`: quy tắc bảo mật dán vào Firebase

## Thêm nội dung một lớp

Tạo `data/gradeN.js`:

```js
GS.add(N, [
  { t: "Tên Unit",
    v: [["từ", "nghĩa", "Câu ví dụ có chứa từ."], ...],   // 8 từ
    g: { t: "Tên điểm ngữ pháp", f: "Công thức", n: "Giải thích", ex: ["Ví dụ"],
         q: [["Câu có ___", ["A", "B", "C"], 0, "Giải thích đáp án"]] } }
]);
```

Rồi thêm `<script src="data/gradeN.js"></script>` vào `index.html`.

## Bài tập từ vựng 4 cấp độ

1. Nhận biết (dễ): từ tiếng Anh → chọn nghĩa
2. Ghi nhớ (trung bình): nghĩa → chọn từ
3. Vận dụng (khá): điền từ vào chỗ trống trong câu ví dụ (chọn đáp án)
4. Thành thạo (khó): tự gõ từ, có gợi ý chữ cái đầu

Tiến độ được lưu trong trình duyệt (localStorage, khóa `gs-progress-v1`, hoặc `gs-progress-v1:<tên đăng nhập>` khi có đăng nhập) và đồng bộ lên Firebase.

## Bản quyền

Mọi từ vựng, câu ví dụ và bài tập là nội dung tự biên soạn theo chủ đề từng Unit; không sao chép bài đọc hay bài tập của sách giáo khoa.
