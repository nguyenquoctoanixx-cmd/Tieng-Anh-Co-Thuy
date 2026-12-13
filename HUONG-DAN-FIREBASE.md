# Hướng dẫn bật đăng nhập và đưa web lên mạng

Làm một lần, mất khoảng 20 phút. Mọi bước đều miễn phí (gói Spark của Firebase, gói Hobby của Vercel). Cô chỉ cần một tài khoản Gmail.

Sau khi xong:

- Học sinh phải đăng nhập bằng tài khoản cô cấp thì mới vào học được.
- Tiến độ và điểm của từng em được lưu trên máy chủ, đổi máy vẫn còn.
- Cô vào trang `quan-ly.html` để tạo tài khoản cho cả lớp và xem điểm.

Giao diện Firebase chủ yếu bằng tiếng Anh, nên dưới đây ghi tên nút đúng như trên màn hình.

## Bước 1. Tạo dự án Firebase

1. Mở <https://console.firebase.google.com> và đăng nhập bằng Gmail của cô.
2. Bấm **Create a project** (hoặc **Get started by setting up a Firebase project**).
3. Đặt tên, ví dụ `thuy-edu`, bấm **Continue**.
4. Ở màn hình hỏi về Gemini và Google Analytics: tắt Google Analytics cho gọn, rồi bấm **Create project**. Đợi khoảng 30 giây, bấm **Continue**.

## Bước 2. Bật đăng nhập bằng email và tạo tài khoản cô giáo

1. Thanh bên trái: **Build** (hoặc **Security**) > **Authentication** > bấm **Get started**.
2. Tab **Sign-in method**: chọn **Email/Password**, bật công tắc đầu tiên (**Enable**), để nguyên công tắc "Email link", bấm **Save**.
3. Sang tab **Users** > **Add user**: nhập email của cô và một mật khẩu (ít nhất 6 ký tự). Đây là tài khoản để cô vào trang quản lý. Bấm **Add user**.

## Bước 3. Tạo cơ sở dữ liệu lưu điểm

1. Thanh bên trái: **Build** (hoặc **Databases & Storage**) > **Firestore Database** > **Create database**.
2. Chọn **Standard edition** nếu được hỏi. Vị trí (Location) chọn **asia-southeast1 (Singapore)** cho nhanh, bấm **Next**.
3. Chọn **Start in production mode**, bấm **Create**.
4. Khi cơ sở dữ liệu đã tạo xong, mở tab **Rules**. Xoá hết chữ trong ô, rồi dán toàn bộ nội dung file `firestore.rules` trong kho này vào.
5. Kiểm tra dòng có chữ `// TEACHER`: email ở đó phải đúng là email cô vừa tạo ở bước 2 (viết chữ thường). Bấm **Publish**.

## Bước 4. Lấy mã cấu hình cho website

1. Bấm biểu tượng bánh răng cạnh **Project Overview** > **Project settings**.
2. Kéo xuống mục **Your apps**, bấm biểu tượng **</>** (Web).
3. Đặt tên app, ví dụ `website`. **Không** cần tích "Firebase Hosting". Bấm **Register app**.
4. Màn hình hiện một đoạn mã có `const firebaseConfig = { ... }`. Cô chụp màn hình hoặc chép đoạn đó gửi cho Claude, kèm email cô giáo. Claude sẽ điền vào file `js/firebase-config.js`.

   Nếu cô tự điền: mở `js/firebase-config.js` trên GitHub, bấm biểu tượng bút chì, chép 4 giá trị `apiKey`, `authDomain`, `projectId`, `appId` vào đúng chỗ, điền email cô vào `teacherEmail`, rồi bấm **Commit changes**.

   Mã cấu hình này không phải mật khẩu. Nó được phép công khai trên web; dữ liệu được bảo vệ bằng `firestore.rules` ở bước 3.

## Bước 5. Đưa website lên mạng bằng Vercel

Website của cô hiện ở địa chỉ <https://thuyedu.vercel.app>. Nếu cần làm lại từ đầu:

1. Mở <https://vercel.com/signup>, chọn **Continue with GitHub**, đăng nhập GitHub và đồng ý cấp quyền.
2. Bấm **Add New…** > **Project**. Ở danh sách kho GitHub, bấm **Import** cạnh **Tieng-Anh-Co-Thuy**. Nếu không thấy kho, bấm **Adjust GitHub App Permissions** và cho phép Vercel đọc kho này.
3. Framework Preset để **Other**, các ô build để trống. Bấm **Deploy**.
4. Sau khoảng một phút sẽ có địa chỉ dạng `ten-du-an.vercel.app`. Muốn đổi tên: vào dự án > **Settings** > **Domains**.

Từ giờ, mỗi lần nhánh `main` trên GitHub thay đổi, Vercel tự cập nhật website.

(Dùng Netlify cũng được: <https://app.netlify.com>, **Add new project** > **Import an existing project** > GitHub, chọn kho, bấm **Deploy**.)

## Bước 6. Cho phép địa chỉ web được đăng nhập

1. Quay lại Firebase > **Authentication** > tab **Settings** > **Authorized domains**.
2. Bấm **Add domain**, nhập `thuyedu.vercel.app` (không có `https://`). Bấm **Add**.

Thiếu bước này thì học sinh bấm đăng nhập sẽ báo lỗi. Nếu sau này đổi sang địa chỉ khác, nhớ thêm địa chỉ đó vào đây.

## Bước 7. Tạo tài khoản cho học sinh

1. Mở <https://thuyedu.vercel.app/quan-ly.html>, đăng nhập bằng email và mật khẩu cô giáo.
2. Thêm từng em, hoặc dán cả danh sách lớp vào ô "Thêm cả lớp một lần" (mỗi dòng: `Họ và tên ; Lớp`, có thể dán thẳng hai cột từ Excel).
3. Web tự đặt tên đăng nhập (ví dụ `anhnm.6a1`) và mật khẩu 6 số. Cô chép bảng kết quả để phát cho học sinh: mật khẩu chỉ hiện một lần.
4. Học sinh mở <https://thuyedu.vercel.app>, nhập tên đăng nhập và mật khẩu là vào học.

Bảng "Danh sách học sinh" cho thấy số bài đã làm, điểm cao nhất từng bài kiểm tra và lần học gần nhất. Nút "Tải file Excel (CSV)" tải điểm về máy.

## Câu hỏi thường gặp

**Học sinh quên mật khẩu?** Vào Firebase > Authentication > Users, tìm `<tên đăng nhập>@hocsinh.thuyedu.local`, bấm dấu ba chấm > **Delete account**. Sau đó tạo lại trên trang quản lý với đúng tên đăng nhập cũ và mật khẩu mới. Điểm cũ vẫn giữ nguyên.

**Học sinh nghỉ học?** Xoá tài khoản như trên. Muốn xoá luôn điểm: Firebase > Firestore Database > `hocsinh` > chọn tên em đó > **Delete document**.

**Người lạ tự tạo tài khoản được không?** Không vào học được: web chỉ cho vào những tài khoản có hồ sơ do cô tạo trên trang quản lý.

**Có tốn tiền không?** Gói miễn phí của Firebase cho phép 50.000 lượt đọc và 20.000 lượt ghi mỗi ngày, đủ cho vài trăm học sinh. Không cần nhập thẻ thanh toán.
