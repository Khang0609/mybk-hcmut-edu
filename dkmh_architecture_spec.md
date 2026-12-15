# Đặc tả kiến trúc hệ thống đăng ký môn học (HCMUT DKMH)

Tài liệu này mô tả kiến trúc frontend và backend của cổng đăng ký môn học HCMUT tại `https://mybk.hcmut.edu.vn/dkmh/dangKyMonHocForm.action`. Toàn bộ thông tin được trích xuất ở chế độ chỉ đọc trong đợt đăng ký `HK262_D2`, với `hocKyId = 710` và `dotDKId = 791`.

---

## 1. Tổng quan kiến trúc và công nghệ

Phía backend chạy trên Java Web và Apache Struts 2 qua các endpoint `.action`, kết hợp Hibernate/JPA với entity `com.lb.jwitter.Tbl_DKMH_Ketqua`. Phần lớn endpoint trả về HTML fragment để chèn trực tiếp vào DOM. Các endpoint thay đổi dữ liệu hoặc thông báo lỗi trả về JSON có dạng `{ "code": "...", "msg": "..." }`.

Phía frontend là một container giao diện đơn trang trên nền AdminLTE, Bootstrap và jQuery 2.2.3. Toàn bộ logic xử lý phía client nằm trong một thẻ `<script>` inline khoảng 20 KB trên trang `dangKyMonHocForm.action`. Trang nạp các thư viện và plugin sau từ `/dkmh/`:

- Thư viện giao diện: `plugins/jQuery/jquery-2.2.3.min.js`, `bootstrap/js/bootstrap.min.js`, `plugins/slimScroll/jquery.slimscroll.min.js`, `plugins/fastclick/fastclick.js`, `dist/js/app.min.js`, `dist/js/demo.js`.
- Plugin jQuery bổ sung:
  - `jquery/jExpand/jExpand.js`
  - `jquery/keyEnter/keyenter.js` để bắt sự kiện phím Enter trên `#txtMSMHSearch`
  - `jquery/dontlook.tablegroup/jquery.tablegroup.pack.js`
  - `jquery/p-loading-master/dist/js/p-loading.min.js` để hiển thị lớp phủ tải dữ liệu qua `mask()` và `unmask()`
  - `jquery/bootstrap-notify.js` để hiển thị thông báo nổi qua `notify()`

---

## 2. Luồng chuyển đổi trạng thái và hàm JS phía client

### 2.1. Điều hướng view đơn trang
Trang dùng hàm `dangKyMonHocFormShow(id)` để ẩn cả 3 container chính trong `section#content.content` và chỉ hiển thị 1 view tại một thời điểm:

```javascript
function dangKyMonHocFormShow(id) {
    $('#div-DanhSachHocKy').hide();
    $('#div-KetQuaDKView').hide();
    $('#div-DangKyMonHoc').hide();
    $('#' + id).show();
}
```

Luồng chuyển đổi gồm 3 bước:

1. Tại trang danh sách học kỳ `#div-DanhSachHocKy`, người dùng nhấn vào một dòng học kỳ có sự kiện `onclick="ketQuaDangKyView(hocKyId, getDanhSachDotDK); ..."`.
2. Hàm `ketQuaDangKyView(hocKyId, callback)` gửi `POST ketQuaDangKyView.action`, chèn HTML trả về vào `#div-KetQuaDKViewResponse`, gọi `dangKyMonHocFormShow("div-KetQuaDKView")`, rồi chạy callback `getDanhSachDotDK(hocKyId)`. Màn hình này có nút `TRANG CHÍNH` để gọi `dangKyMonHocFormShow('div-DanhSachHocKy')` và nút `ĐĂNG KÝ/ HIỆU CHỈNH` để gọi `dangKyMonHocFormShow('div-DangKyMonHoc')`.
3. Tại giao diện đăng ký môn học `#div-DangKyMonHoc`, người dùng chọn đợt đăng ký ở bảng `#tblDotDK` như `#dotDKId791`, kích hoạt `getLichDangKyByDotDKId(el, dotDKHocVienId, dotDKId, khongDangKyYN, lyDo)` và `getMonHocDangKyByDotDKId(dotDkId)`. Khi `getMonHocDangKyByDotDKId` hoàn tất, hệ thống nạp form tìm kiếm `#divMonHocDangKyForm`, ẩn các dòng chẵn của `#tblMonHocMoLop` ngoài dòng đầu `tr:first-child`, rồi tự động gọi `getKetQuaDangKy()`.

### 2.2. Tìm kiếm và mở rộng chi tiết nhóm lớp
- `searchMonHocDangKy()` đọc giá trị `#txtMSMHSearch`. Nếu ô nhập rỗng, hàm truyền một khoảng trắng `" "` vào `searchMonHocDangKyByMSMH(" ")` để tải toàn bộ danh sách môn học mở lớp.
- `searchMonHocDangKyByMSMH(msmh)` gửi `POST searchMonHocDangKy.action`, nạp bảng `#tblMonHocMoLop` vào `#divMonHocDangKyListResponse`, rồi ẩn toàn bộ `tr:even` ngoại trừ dòng tiêu đề `tr:first-child`.
- `getThongTinNhomLopMonHoc(el, monHocId)` bật tắt hiển thị dòng `tr` kế tiếp qua `next("tr")`, đổi qua lại giữa class `.mh-not-avail-detail` và `.mh-not-avail-detail-show`, đồng thời xoay icon `.arrow` giữa `fa-angle-right` và `fa-angle-down` cùng `.big-arrow` giữa `fa-chevron-right` và `fa-chevron-down`. Nếu `#divTKBMonHoc<monHocId>` đang rỗng, hàm gửi `POST getThongTinNhomLopMonHoc.action` để nạp bảng `#tkbLT<monHocId>`. Nếu vùng này đã có nội dung, hàm xóa rỗng `#divTKBMonHoc<monHocId>` khi thu gọn. Trong mã nguồn gốc, lời gọi `unmask(responseId)` ở nhánh `success` bị comment.
- `showAvailOnly()` lọc các môn còn trống chỗ bằng cách ẩn hoặc hiện `.mh-not-avail` và `.mh-not-avail-detail-show` theo trạng thái `#checkMHAvail`.

### 2.3. Modal và các hàm tiện ích
- `hieuChinhKetQuaDangKyForm(ketquaId)` gửi `hieuChinhKetQuaDangKyForm.action`, nạp HTML vào `#hieuChinhKetQuaDangKyResponseDiv` và mở modal đổi nhóm lớp `#hieuChinhKetQuaDangKyModal`.
- Modal dùng chung `#commonModal` nhận nội dung vào `#commonModalBody` từ `xemLichSuDangKy()` khi `#hdDotDKId` khác rỗng và từ `ctdtForm()`. Hàm `getThoiKhoaBieuDuKien()` nạp dữ liệu vào `#divThoiKhoaBieuDuKienResponse` rồi mở `#commonModal`.
- `mask(elId)` và `unmask(elId)` bật tắt `ploading` trên `#<elId>` hoặc `body`.
- `notify(clazz, msg)` hiển thị thông báo qua `jQuery.notify` với các mức `success` dùng kiểu `info`, `notice` hoặc `notice1` hoặc `warning` dùng kiểu `warning`, và `error` dùng kiểu `danger` với thời gian hiển thị 10000 ms.
- `groupTable(tableId, columns)` và `group(...)` gộp ô theo thuộc tính `rowspan` cho các dòng có giá trị giống nhau.
- `ajaxExe(url, dataString, responseId)` gửi yêu cầu AJAX `POST` dùng chung. Hàm thử parse JSON `{code, msg}` để gọi `notify`, nếu không phải JSON thì chèn HTML vào `#<responseId>`.
- `logout()` kiểm tra `input[name='dkmh_XacNhanYN']`. Nếu sinh viên chưa xác nhận kết quả đăng ký, hàm mở hộp thoại `jQuery.msgBox` cảnh báo trước khi chuyển hướng sang `logout.action`.

---

## 3. Danh mục `.action` endpoint và schema payload

Mọi lời gọi AJAX đều dùng phương thức `POST` với `Content-Type: application/x-www-form-urlencoded`, ngoại trừ `logout.action` dùng điều hướng `GET`.

### 3.1. Nhóm endpoint đọc dữ liệu

| Endpoint | Hàm JS gọi | Payload (`data`) | Target DOM và kiểu trả về | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| `ketQuaDangKyView.action` | `ketQuaDangKyView(hocKyId, callback)` | `hocKyId=<id>` | `#div-KetQuaDKViewResponse`, HTML | Tải bảng tổng hợp đăng ký môn học theo học kỳ |
| `getDanhSachDotDK.action` | `getDanhSachDotDK(hocKyId)` | `hocKyId=<id>` | `#divDotDKResponse`, HTML `#tblDotDK` | Xóa trắng các vùng lịch, form môn học, kết quả cũ |
| `getLichDangKy.action` | `getLichDangKyByDotDKId(...)` | `dotDKId=<id>&dotDKHocVienId=<id>` | `#divLichDangKyResponse`, HTML hoặc JSON `{code, msg}` | Cập nhật trạng thái `.active` trên `#tblDotDK` |
| `getDanhSachMonHocDangKy.action` | `getMonHocDangKyByDotDKId(dotDkId)` | `dotDKId=<id>` | `#divMonHocDangKyForm`, HTML | Sau khi nạp sẽ gọi `getKetQuaDangKy()` |
| `searchMonHocDangKy.action` | `searchMonHocDangKyByMSMH(msmh)` | `msmh=<keyword>`, rỗng gửi `" "` | `#divMonHocDangKyListResponse`, HTML `#tblMonHocMoLop` | Trả về danh sách cặp `tr#monHoc<id>` và `tr.detail` |
| `getThongTinNhomLopMonHoc.action` | `getThongTinNhomLopMonHoc(el, monHocId)` | `monHocId=<id>` | `#divTKBMonHoc<monHocId>`, HTML `#tkbLT<monHocId>` | Trả về danh sách nhóm lớp và bảng thời khóa biểu chi tiết |
| `getKetQuaDangKy.action` | `getKetQuaDangKy()` | `""` | `#divKetQuaDangKyResponse`, HTML hoặc JSON `{code, msg}` | Danh sách môn đã đăng ký |
| `hieuChinhKetQuaDangKyForm.action` | `hieuChinhKetQuaDangKyForm(ketquaId)` | `ketquaId=<id>` | `#hieuChinhKetQuaDangKyResponseDiv`, HTML `#tblNhomLopMonHocHieuChinh` | Nạp danh sách nhóm lớp có thể đổi |
| `lichSuDangKy.action` | `xemLichSuDangKy()` | `""` | `#commonModalBody`, HTML hoặc JSON `{code, msg}` | Yêu cầu `#hdDotDKId` khác rỗng |
| `thoiKhoaBieuDuKienHocVien.action` | `getThoiKhoaBieuDuKien()` | `""` | `#divThoiKhoaBieuDuKienResponse`, HTML | Hiển thị trong `#commonModal` |
| `getCTDTHocVien.action` | `ctdtForm()` | `""` | `#commonModalBody`, HTML hoặc JSON `{code, msg}` | Xem chương trình đào tạo |
| `getAAOUrl.action` | `getAAOUrl(responseId, dotDKId)` | `dotDKId=<id>` | `#<responseId>`, HTML | Lấy liên kết hoặc thông tin AAO theo đợt |
| `xacNhanKetQuaDangKyForm.action` | `xacNhanKetQuaDangKyForm()` | `""` | `#content`, HTML hoặc JSON `{code, msg}` | Mở màn hình xác nhận kết quả |

### 3.2. Nhóm endpoint thay đổi dữ liệu, chỉ ghi nhận từ mã nguồn

| Endpoint | Hàm JS gọi | Payload (`data`) | Kiểu trả về và xử lý UI |
| :--- | :--- | :--- | :--- |
| `dangKy.action` | `dangKyNhomLopMonHoc(el, NLMHId, monHocId)` | `NLMHId=<id>` | JSON `{code, msg}`. Nếu `code != "ERROR"`, hàm đánh dấu `#monHoc<monHocId>.checked`, ẩn nút chọn `el`, hiện icon `.fa-check`, ẩn các nhóm không học kèm qua `input[groupkem][groupkem!=kem<NLMHId>]`, rồi gọi `getKetQuaDangKy()`. Nếu `msg` chứa `"could not insert"` từ lỗi Hibernate `Tbl_DKMH_Ketqua`, hàm hiển thị danh sách nguyên nhân như quá sĩ số, trùng môn, quá tín chỉ. |
| `hieuChinhKetQuaDangKy.action` | `hieuChinhKetQuaDangKy(ketquaId, nlmhId, monHocId, el)` | `ketquaId=<id>&nlmhId=<id>` | JSON `{code, msg}`. Nếu `code == "SUCCESS"`, hàm gọi `getKetQuaDangKy()`, đóng `#hieuChinhKetQuaDangKyModal`, cập nhật `[group=input<monHocId>]` và `[group=img<monHocId>]`, ẩn nhóm không học kèm, rồi kích hoạt `#btnMSMHSearch.click()`. |
| `xoaKetQuaDangKy.action` | `xoaKetQuaDangKy(ketquaId, monHocMa)` | `ketquaId=<id>` | Sau khi người dùng xác nhận qua `confirm(...)`, hàm gửi `POST`, thông báo `'Đã hủy!!!'`, rồi tải lại `getKetQuaDangKy()` và `searchMonHocDangKy()`. |
| `backKetQuaDangKy.action` | `quayLaiTrangThaiTruoc(ketquaId)` | `ketquaId=<id>` | Xác nhận qua `jQuery.msgBox`, trả về HTML vào `#divKetQuaDangKyResponse` hoặc JSON `{code, msg}`. |
| `xacNhanKetQuaDangKy.action` | `xacNhanKetQuaDangKy()` | `""` | Kiểm tra `#hdTrongHanDK != "false"` trước khi gửi, trả về HTML vào `#content` hoặc JSON `{code, msg}`. |
| `logout.action` | `logout()` | Điều hướng GET | Chuyển hướng trình duyệt để đăng xuất. |

---

## 4. Cấu trúc DOM và layout blueprint

### 4.1. Khung layout chính trong `section#content.content`
```html
<div class="wrapper">
  <section id="content" class="content">
    <!-- View 1: Danh sách học kỳ -->
    <section id="div-DanhSachHocKy" class="col-md-12">
      <div class="box box-primary box-solid">
        <div class="box-body no-padding">
          <table class="table table-striped table-hover">
            <tbody>
              <tr onclick="ketQuaDangKyView(hocKyId, getDanhSachDotDK); ...">...</tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- View 2: Xem kết quả đăng ký -->
    <section id="div-KetQuaDKView" class="col-md-12">
      <div class="box box-primary box-solid">
        <div class="box-header"><h3 class="box-title">BẢNG ĐĂNG KÝ MÔN HỌC</h3></div>
        <div id="div-KetQuaDKViewResponse" class="box-body">
          <!-- Nút: dangKyMonHocFormShow('div-DanhSachHocKy') & dangKyMonHocFormShow('div-DangKyMonHoc') -->
        </div>
      </div>
    </section>

    <!-- View 3: Không gian đăng ký môn học -->
    <div id="div-DangKyMonHoc" class="box box-primary box-solid">
      <div class="box-header">
        <h3 class="box-title">
          <span id="titleHocKy2">(HK262_D2) ...</span>
        </h3>
      </div>
      <div class="box-body">
        <div class="row">
          <!-- Cột trái: Đợt đăng ký & Lịch đăng ký -->
          <div class="col-md-3">
            <div id="dotDKListDiv">
              <div id="divDotDKResponse"><!-- table#tblDotDK (tr#dotDKId791.pointer.active) --></div>
            </div>
            <div id="divLichDangKyResponse"></div>
          </div>

          <!-- Cột phải: Tìm kiếm môn học & Phiếu đăng ký -->
          <div class="col-md-9">
            <div id="divDanhSachMH">
              <div id="divMonHocDangKyForm">
                <input id="txtMSMHSearch" name="msmh" class="form-control">
                <button id="btnMSMHSearch" type="button" onclick="searchMonHocDangKy();"></button>
                <div id="divMonHocDangKyListResponse">
                  <div id="divMonHocMoLopResponse" style="height: 350px; overflow: auto;">
                    <table id="tblMonHocMoLop" class="table table-condensed table">
                      <tr class="active">
                        <th>STT</th><th></th><th>Mã MH</th><th>Tên MH</th><th>Số tín chỉ</th><th>BB/TC</th><th></th>
                      </tr>
                      <!-- Lặp mỗi môn học (2 tr liên tiếp) -->
                      <tr id="monHoc15199" onclick="getThongTinNhomLopMonHoc(this, 15199)">
                        <td class="item_list">1</td>
                        <td class="item_list"><label class="text-blue"><i class="fa"></i></label></td>
                        <td class="item_list">AS2033</td>
                        <td class="item_list">Cảm biến &amp; kỹ thuật đo lường</td>
                        <td class="item_list">3.0</td>
                        <td class="item_list">...</td>
                        <td class="item_list"><i class="arrow fa fa-angle-right"></i></td>
                      </tr>
                      <tr class="even detail">
                        <td colspan="7"><div id="divTKBMonHoc15199"></div></td>
                      </tr>
                    </table>
                  </div>
                </div>
              </div>
            </div>
            <div id="divKetQuaDangKyResponse"></div>
          </div>
        </div>
      </div>
    </div>
  </section>
</div>
```

### 4.2. Cấu trúc bảng nhóm lớp và thời khóa biểu trong `#divTKBMonHoc<monHocId>`
```html
<div class="panel panel-default">
  <div class="panel-heading">
    <h4 class="panel-title">AS2033 - Cảm biến &amp; kỹ thuật đo lường</h4>
  </div>
  <div class="panel-body panel-collapse collapse-in">
    <table width="100%" id="tkbLT15199" class="gridTable">
      <thead>
        <tr>
          <th class="title">Nhóm lớp</th>
          <th class="title">DK/ Sĩ số</th>
          <th class="title">Ngôn ngữ</th>
          <th class="title">Nhóm LT</th>
          <th class="title">Giảng viên</th>
          <th class="title">Nhóm BT</th>
          <th class="title">Giảng viên BT/TN</th>
          <th class="title">Sĩ số LT</th>
          <th class="title">#</th>
        </tr>
      </thead>
      <!-- Mỗi nhóm lớp gồm 2 tr: thông tin nhóm + bảng TKB con -->
      <tr style="border-bottom: 2px #ccc solid;">
        <td class="item_list">CC01</td>
        <td class="item_list">36/80</td>
        <td class="item_list">TA</td>
        <td class="item_list">CC01</td>
        <td class="item_list"></td>
        <td class="item_list"></td>
        <td class="item_list"></td>
        <td class="item_list">80</td>
        <td class="item_list">
          <button type="button" group="input15199"
            onclick="dangKyNhomLopMonHoc(this, 1716870, 15199);"
            class="btn btn-block btn-primary btn-xs pull-right">Chọn</button>
          <label class="text-blue pull-right"><i class="fa" aria-hidden="true"></i></label>
        </td>
      </tr>
      <tr>
        <td class="item_list"></td>
        <td class="item_list" colspan="7">
          <table width="100%" class="table">
            <tr style="border-bottom: 2px #ccc solid;">
              <th><em>Thứ</em></th><th><em>Tiết</em></th><th><em>Phòng</em></th>
              <th><em>CS</em></th><th><em>BT/TN</em></th><th><em>Tuần học</em></th>
            </tr>
            <tr>
              <td class="item_list">Thứ 6</td>
              <td class="item_list">- 2 3 - - - - - - - - - - - - -</td>
              <td class="item_list">B1-202</td>
              <td class="item_list">1</td>
              <td class="item_list"></td>
              <td class="item_list">123--6789-12345678------------</td>
            </tr>
          </table>
        </td>
        <td class="item_list"></td>
      </tr>
    </table>
  </div>
</div>
```

### 4.3. Các modal template
- Modal đổi nhóm lớp `#hieuChinhKetQuaDangKyModal.modal.fade.bs-example-modal-lg` nạp nội dung vào `#hieuChinhKetQuaDangKyResponseDiv`, gồm `form#updateNhomLopMonHocForm` chứa `input#updateNhomLopMonHocFormKetquaId`, và `#divDSNhomLopMonHocHieuChinh` chứa `table#tblNhomLopMonHocHieuChinh.table` với các cột `Nhóm lớp`, `Số SV tối đa`, `Số SV đăng ký`, `Ngày`, `Tiết`, `Phòng`, `Đăng ký` gọi `hieuChinhKetQuaDangKy(ketquaId, nlmhId, monHocId, this)`.
- Modal dùng chung `#commonModal.modal.fade.bs-example-modal-lg` nạp nội dung vào `#commonModalBody` cho `lichSuDangKy.action` và `getCTDTHocVien.action`, và vào `#divThoiKhoaBieuDuKienResponse` cho `thoiKhoaBieuDuKienHocVien.action`.

### 4.4. Các hidden input và selector trạng thái
- `#hdDotDKId` lưu `dotDKId` hiện tại và được khởi tạo bằng `0` khi `document.ready`.
- `#hdTrongHanDK` lưu cờ `"true"` hoặc `"false"` để kiểm tra còn hạn đăng ký khi xác nhận.
- `input[name='dkmh_XacNhanYN']` dùng để kiểm tra sinh viên đã xác nhận kết quả đăng ký hay chưa trước khi `logout()`.
- `.checked` là class đánh dấu trên `tr#monHoc<monHocId>` khi môn học đã được đăng ký.
- `.mh-not-avail`, `.mh-not-avail-detail`, `.mh-not-avail-detail-show` điều khiển ẩn hoặc hiện môn học hết chỗ hoặc không khả dụng.
