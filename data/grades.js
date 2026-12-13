/* Danh mục lớp 3–12 và nơi đăng ký nội dung từng lớp.
   Để thêm một lớp: tạo data/gradeN.js gọi GS.add(N, [...]) và thêm thẻ <script> trong index.html. */
window.GS = {
  grades: [
    { n: 3,  units: 20, color: "#ffd6e8" },
    { n: 4,  units: 20, color: "#ffc8e1" },
    { n: 5,  units: 20, color: "#ffd0f0" },
    { n: 6,  units: 12, color: "#f6d3ff" },
    { n: 7,  units: 12, color: "#ffcfe0" },
    { n: 8,  units: 12, color: "#ffc2dc" },
    { n: 9,  units: 12, color: "#f9d6ff" },
    { n: 10, units: 10, color: "#ffd9e6" },
    { n: 11, units: 10, color: "#ffcbe8" },
    { n: 12, units: 10, color: "#f2d4ff" }
  ],
  data: {},
  add(n, units) { this.data[n] = units; }
};
