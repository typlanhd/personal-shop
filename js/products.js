/* Danh mục, sản phẩm mẫu và logic lọc / sắp xếp. */
(() => {
  'use strict';

  const CATEGORIES = [
    { id: 'an-vat', name: 'Đồ ăn vặt', image: 'assets/images/ricepaper-1.svg' },
    { id: 'banh-ngot', name: 'Bánh & tráng miệng', image: 'assets/images/cake-1.svg' },
    { id: 'do-uong', name: 'Đồ uống', image: 'assets/images/peachtea-1.svg' },
    { id: 'gia-vi', name: 'Gia vị & đồ nhà làm', image: 'assets/images/satay-1.svg' }
  ];

  const WARRANTY = 'Kiểm tra khi nhận hàng. Nếu món bị hỏng, đổ vỡ hoặc giao sai, nhắn Zalo kèm ảnh ngay trong ngày để được đổi hoặc hoàn tiền.';
  const ALLERGY = 'Lưu ý dị ứng: hỏi shop về thành phần trước khi đặt.';

  /* [ảnh, tên, mã, danh mục, giá gốc, giá KM, tồn, nổi bật, mới, bán chạy, mô tả, thành phần & thông tin, đặc điểm, bảo quản & dùng] */
  const RAW = [
    ['ricepaper', 'Bánh tráng trộn sa tế', 'SOY-AV01', 'an-vat', 35000, 29000, 40, true, false, true,
      'Chua cay mặn ngọt, đủ vị, ăn là ghiền.', 'Khối lượng: 250 g\nThành phần: Bánh tráng, sa tế, khô bò, đậu phộng, rau răm\nHạn dùng: Trong ngày', 'Trộn khi có đơn\nĐộ cay chỉnh theo ý', 'Ăn ngon nhất trong vài giờ sau khi nhận.'],
    ['driedbeef', 'Khô bò sợi cay', 'SOY-AV02', 'an-vat', 160000, 139000, 20, true, false, true,
      'Sợi mềm dai, cay thơm, hợp nhâm nhi.', 'Khối lượng: 250 g\nThành phần: Thịt bò, ớt, sả, gia vị\nHạn dùng: 30 ngày', 'Đóng hũ kín\nTiện mang theo', 'Để nơi khô mát, mở hũ rồi thì cất ngăn mát.'],
    ['cashew', 'Hạt điều rang muối', 'SOY-AV03', 'an-vat', 180000, 0, 25, false, false, false,
      'Hạt to, giòn, vị mặn nhẹ.', 'Khối lượng: 500 g\nThành phần: Hạt điều, muối\nHạn dùng: 6 tháng', 'Rang giòn\nGiữ vỏ lụa', 'Đậy kín sau khi dùng.'],
    ['cookie', 'Bánh quy socola chip', 'SOY-BN04', 'banh-ngot', 95000, 79000, 30, false, true, false,
      'Giòn rìa, mềm giữa, nhiều socola.', 'Quy cách: Hộp 8 cái\nThành phần: Bột mì, bơ, trứng, đường, socola\nHạn dùng: 7 ngày', 'Nướng theo mẻ nhỏ\nHộp quà gọn đẹp', 'Để hộp kín ở nhiệt độ phòng.'],
    ['flan', 'Bánh flan caramel', 'SOY-BN05', 'banh-ngot', 60000, 0, 0, true, false, true,
      'Mịn mượt, thơm trứng sữa.', 'Quy cách: Set 5 hũ\nThành phần: Trứng, sữa, đường\nHạn dùng: 3 ngày (ngăn mát)', 'Không rỗ\nKèm nước caramel', 'Bảo quản ngăn mát, dùng lạnh.'],
    ['cake', 'Bánh kem dâu cắt lát', 'SOY-BN06', 'banh-ngot', 45000, 39000, 15, false, true, false,
      'Cốt mềm, kem nhẹ, dâu chua ngọt.', 'Quy cách: 1 phần\nThành phần: Bột mì, trứng, kem sữa, dâu\nHạn dùng: 2 ngày (ngăn mát)', 'Ít ngọt\nCó hộp riêng', 'Giữ lạnh, tránh để ngoài quá 1 giờ.'],
    ['soymilk', 'Sữa đậu nành lá dứa', 'SOY-DU07', 'do-uong', 25000, 0, 50, true, true, true,
      'Đậu nành xay nấu, thơm lá dứa.', 'Dung tích: 500 ml\nThành phần: Đậu nành, lá dứa, đường\nHạn dùng: 2 ngày (ngăn mát)', 'Nấu trong ngày\nChọn ít đường được', 'Lắc đều, uống lạnh hoặc hâm nóng.'],
    ['peachtea', 'Trà đào cam sả', 'SOY-DU08', 'do-uong', 35000, 30000, 40, false, false, true,
      'Mát lạnh, thơm sả, có miếng đào giòn.', 'Dung tích: 500 ml\nThành phần: Trà, đào, cam, sả, đường\nHạn dùng: Trong ngày', 'Đá để riêng\nChọn độ ngọt', 'Uống ngay hoặc cất ngăn mát.'],
    ['milktea', 'Trà sữa trân châu', 'SOY-DU09', 'do-uong', 39000, 0, 35, false, false, false,
      'Trà đậm, sữa béo vừa, trân châu dẻo.', 'Dung tích: 500 ml\nThành phần: Trà đen, sữa, đường, trân châu\nHạn dùng: Trong ngày', 'Trân châu để riêng\nChọn độ ngọt', 'Dùng trong 4 giờ để trân châu còn dẻo.'],
    ['satay', 'Sa tế tôm nhà làm', 'SOY-GV10', 'gia-vi', 65000, 55000, 22, true, false, false,
      'Thơm tôm, cay nồng, trộn gì cũng ngon.', 'Khối lượng: 200 g\nThành phần: Ớt, tôm khô, tỏi, sả, dầu ăn\nHạn dùng: 2 tháng', 'Đóng hũ thủy tinh\nDùng cho nhiều món', 'Dùng muỗng khô, mở nắp rồi thì cất ngăn mát.'],
    ['fishsauce', 'Nước mắm chua ngọt pha sẵn', 'SOY-GV11', 'gia-vi', 40000, 0, 18, false, true, false,
      'Pha sẵn tỏi ớt, dùng ngay.', 'Dung tích: 300 ml\nThành phần: Nước mắm, đường, chanh, tỏi, ớt\nHạn dùng: 7 ngày (ngăn mát)', 'Vị cân bằng\nTiện cho bữa cơm', 'Bảo quản ngăn mát, lắc trước khi dùng.'],
    ['jam', 'Mứt dâu tằm', 'SOY-GV12', 'gia-vi', 85000, 72000, 10, false, true, false,
      'Chua ngọt tự nhiên, ăn với bánh mì hoặc pha nước.', 'Khối lượng: 300 g\nThành phần: Dâu tằm, đường, chanh\nHạn dùng: 2 tháng', 'Còn nguyên miếng quả\nHũ thủy tinh', 'Cất ngăn mát sau khi mở.']
  ];

  const SEED = RAW.map((r, i) => {
    const [img, name, code, category, price, salePrice, stock, featured, isNew, bestSeller, shortDesc, specs, features, usage] = r;
    return {
      id: i + 1, name, code, category, price, salePrice, stock, featured, isNew, bestSeller,
      visible: true,
      images: [`assets/images/${img}-1.svg`, `assets/images/${img}-2.svg`],
      shortDesc,
      description: `${shortDesc} Nhắn Zalo để hỏi về khẩu vị, thời gian giao và cách bảo quản trước khi đặt. ${ALLERGY}`,
      specs, features, usage, warranty: WARRANTY,
      createdAt: new Date(Date.UTC(2026, 10, 1 + i * 3)).toISOString()
    };
  });

  const finalPrice = (p) => (p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price);
  const discount = (p) => Math.round((1 - finalPrice(p) / p.price) * 100) || 0;
  const categoryName = (id) => (CATEGORIES.find((c) => c.id === id) || {}).name || 'Khác';

  /* Bỏ dấu để tìm "den ban" vẫn ra "Đèn bàn". */
  const normalize = (s) => String(s).toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();

  function query(list, { search = '', category = 'all', tag = 'all', sort = 'default' } = {}) {
    const key = normalize(search);
    const result = list.filter((p) => p.visible
      && (category === 'all' || p.category === category)
      && (tag === 'all' || p[tag])
      && (!key || normalize(`${p.name} ${p.code}`).includes(key)));
    const sorters = {
      default: (a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id,
      'price-asc': (a, b) => finalPrice(a) - finalPrice(b),
      'price-desc': (a, b) => finalPrice(b) - finalPrice(a),
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt)
    };
    return result.sort(sorters[sort] || sorters.default);
  }

  SOY.catalog = { CATEGORIES, SEED, finalPrice, discount, categoryName, query };
})();
