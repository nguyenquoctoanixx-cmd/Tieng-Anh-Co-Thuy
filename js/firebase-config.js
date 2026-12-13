/* Cấu hình Firebase cho đăng nhập học sinh.
   Để TRỐNG apiKey thì web chạy không cần đăng nhập (chế độ demo).
   Cách lấy các giá trị này: xem HUONG-DAN-FIREBASE.md, bước 4. */
window.THUYEDU = {
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },
  /* Email tài khoản của cô giáo (dùng để vào trang quan-ly.html). Phải trùng với email trong firestore.rules. */
  teacherEmail: '',
  /* Tên đăng nhập của học sinh được ghép thành email ảo: <tên đăng nhập>@<studentDomain>.
     Không cần là email thật. Nếu đổi thì sửa cả trong firestore.rules. */
  studentDomain: 'hocsinh.thuyedu.local'
};
GS.needLogin = !!window.THUYEDU.firebase.apiKey;
