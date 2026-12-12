import type { FaqItem, GlossaryTerm } from "./types";

export const FAQ_ITEMS: FaqItem[] = [
  // Newbie & Class Promotion
  {
    id: "faq-starter-class",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Người mới chơi nên chọn Kiếm (Chiến Binh) hay Trượng (Pháp Sư)?",
    aliases: ["chon nghe", "tan thu", "kiem hay truong", "starter"],
    answer:
      "Nếu muốn dễ chơi, tự đi map mượt và ít chết khi F2P: chọn Chiến Binh (Kiếm) → Đấu Sĩ (hút máu tốt) hoặc Kỵ Sĩ (tank cực được săn đón). Nếu thích sát thương AoE bùng nổ, dọn quái nhanh và đánh Boss lớn nhiều ô: chọn Pháp Sư (Trượng) → Thuật Sĩ. Lưu ý từ Cấp 100 game cho phép chuyển đổi nhánh nghề linh hoạt nên không sợ chọn sai vĩnh viễn.",
    relatedHref: "/classes",
    relatedLabel: "Xem cây chuyển chức T1–T4",
  },
  {
    id: "faq-t3-unlock",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Điều kiện mở khóa Chuyển Chức Bậc 3 (T3) tại Aqualis là gì?",
    aliases: ["mo t3", "chuyen chuc t3", "aqualis", "cap 82", "48 16"],
    answer:
      "Cần đạt đồng thời 3 điều kiện bắt buộc: (1) Nhân vật đạt Cấp 82 (mở server từ Ngày 12; F2P/nạp nhẹ thường chạm vào Ngày 14–17), (2) Tổng cấp nghề đạt 48, và (3) Cấp nghề T2 đạt 16.",
    relatedHref: "/roadmap",
    relatedLabel: "Xem lộ trình T2 → T3",
  },
  {
    id: "faq-t4-unlock",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Khi nào mở Chuyển Chức Bậc 4 (T4 / Mùa 2) và có những nghề nào?",
    aliases: ["mo t4", "loong haven", "mua 2", "cap 106"],
    answer:
      "T4 mở tại khu vực Loong Haven (Mùa 2) ở Cấp 106 (~47 ngày tuổi server). 4 nghề T4 tương ứng là: Chinh Phạt (Conqueror từ Đấu Sĩ), Hộ Vệ (Guardian từ Kỵ Sĩ), Hủy Diệt (Destroyer từ Thuật Sĩ) và Khống Chế (Controller từ Hiền Triết).",
    relatedHref: "/roadmap",
    relatedLabel: "Xem giai đoạn T4 Loong Haven",
  },
  {
    id: "faq-bed-exp",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Nên thu hoạch EXP Giường mấy lần mỗi ngày để lên cấp nhanh nhất?",
    aliases: ["exp giuong", "bed exp", "36 gio", "len cap nhanh"],
    answer:
      "Chỉ thu hoạch EXP Giường ĐÚNG 1 LẦN DUY NHẤT ngay trước giờ reset ngày (sau khi bạn đã đẩy ải lên tầng cao nhất trong ngày đó). Lưu ý trần tích lũy tối đa là 36 giờ, đừng để tràn trần.",
    relatedHref: "/tools",
    relatedLabel: "Mở đồng hồ đếm EXP Giường 36h",
  },
  {
    id: "faq-cart-upgrade",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Nâng cấp Xe Đẩy (Cart) nên ưu tiên hạng mục nào trước?",
    aliases: ["xe day", "cart", "go da", "tai nguyen"],
    answer:
      "Luôn giữ Gỗ và Đá của Xe Đẩy cao hơn các hạng mục còn lại (Cát Thời Gian, Quặng Thô, Rolla) từ 10–15 cấp (khoảng 20–30%) để tối đa hóa lãi kép tài nguyên ngoại tuyến.",
    relatedHref: "/roadmap",
    relatedLabel: "Xem kỷ luật vận hành hằng ngày",
  },
  {
    id: "faq-overcome-lc-wall",
    category: "newbie",
    categoryLabel: "Tân thủ & Chuyển chức",
    question: "Đang kẹt map/ải vì thiếu Lực Chiến (ví dụ Cinder Ridge 5) thì làm sao vượt?",
    aliases: ["ket map", "vuot ai", "chenh lech lc", "cinder ridge 5"],
    answer:
      "Đừng đánh chay liên tục. Hãy kết hợp cùng lúc Tượng tăng sức mạnh + Thức ăn nấu nướng + thử lại 4–5 lần để tận dụng biến số né đòn và bạo kích — mẹo này giúp vượt ải chênh lệch 20–25% Lực Chiến.",
    relatedHref: "/roadmap",
    relatedLabel: "Xem bảng ngưỡng LC & mẹo vượt ải",
  },
  // Damage & Fake CP
  {
    id: "faq-fake-cp",
    category: "damage",
    categoryLabel: "Sát thương & Lực chiến ảo",
    question: "Tại sao Lực Chiến (LC) mình cao hơn người khác nhưng đánh Boss lại yếu hơn?",
    aliases: ["luc chien ao", "lc cao van yeu", "real dps", "sat thuong thuc"],
    answer:
      "Vì tổng Lực Chiến hiển thị cộng gộp nhiều chỉ số Máu/Phòng Thủ rời rạc không tham gia vào công thức gây sát thương. Sát thương thực phụ thuộc vào 4 tầng: (1) Đủ Chính Xác để không bị Boss chặn đòn (bị chặn giảm 50% ST & mất Chí Mạng), (2) Dòng nền trang bị chuẩn nghề (như Tinh Thông Nguyên Tố), (3) Dồn 4 ô Cộng Hưởng 1 nguyên tố Cổ Vật, và (4) Bậc Ngọc 1,5x.",
    relatedHref: "/mechanics",
    relatedLabel: "Xem 4 tầng công thức sát thương",
  },
  {
    id: "faq-spd-boss",
    category: "damage",
    categoryLabel: "Sát thương & Lực chiến ảo",
    question: "Chỉ số Tốc Độ (SPD) cần nâng tới mức nào là tối ưu?",
    aliases: ["toc do", "spd", "ct", "luot hanh dong"],
    answer:
      "Mức chuẩn PvE tốt nhất là 1,1x – 1,9x SPD Boss để đi trước xả vòng chiêu và kích hiệu ứng, phần còn lại dồn hết cho Tinh Thông Nguyên Tố & Chí Mạng. Mốc 2,0x SPD Boss cho ~+17% lượt hành động nhưng chỉ nên lấy nếu không phải hy sinh sát thương.",
    relatedHref: "/tools",
    relatedLabel: "Dùng Máy tính SPD / CT",
  },
  {
    id: "faq-sorcerer-skill-swap",
    category: "damage",
    categoryLabel: "Sát thương & Lực chiến ảo",
    question: "Thuật Sĩ / Đại Pháp Sư khi nào nên đổi Nguyên Tố Hòa Hợp sang Bí Thuật Sấm Sét?",
    aliases: ["thuat si", "bi thuat sam set", "nguyen to hoa hop", "tinh thong 100"],
    answer:
      "Khi Tinh Thông Nguyên Tố vượt mốc 100–150%, thay Nguyên Tố Hòa Hợp bằng Bí Thuật Sấm Sét sẽ cho tổng DPS cao hơn. Ngoài ra khi đi cùng Kỵ Sĩ (không bị chết sốc), hãy tháo Ảo Ảnh Hư Không để lắp đủ 4 Bí Thuật sát thương.",
    relatedHref: "/classes/sorcerer",
    relatedLabel: "Xem hướng dẫn chi tiết Thuật Sĩ",
  },
  {
    id: "faq-knight-block",
    category: "damage",
    categoryLabel: "Sát thương & Lực chiến ảo",
    question: "Kỵ Sĩ tại sao phải đẩy Tỷ Lệ Chặn vượt 100%?",
    aliases: ["ky si", "ty le chan", "block rate", "100%"],
    answer:
      "Vì công thức game tính: Tỷ lệ chặn thực = Chặn của bạn − Chính Xác của Boss. Đẩy Chặn vượt 100% giúp bù trừ Chính Xác Boss, luôn giảm 50% sát thương nhận vào và vô hiệu hóa hoàn toàn Chí Mạng của Boss.",
    relatedHref: "/classes/knight",
    relatedLabel: "Xem build Kỵ Sĩ",
  },
  {
    id: "faq-sage-aqualis",
    category: "damage",
    categoryLabel: "Sát thương & Lực chiến ảo",
    question: "Hiền Triết cần lưu ý gì khi đánh Boss tầng S ở Aqualis?",
    aliases: ["hien triet", "trieu hoi", "hut mau", "aqualis"],
    answer:
      "Tại hầm ngục biển Aqualis, TUYỆT ĐỐI không mang kỹ năng triệu hồi khi gặp Boss tầng S có cơ chế hút máu diện rộng (vì đệ triệu hồi bị hút máu ngược hồi đầy cho Boss). Ngoài ra hãy tháo các chiêu đẩy lùi làm văng quái khỏi vùng AoE.",
    relatedHref: "/classes/sage",
    relatedLabel: "Xem build Hiền Triết",
  },
  // Gear & Gems
  {
    id: "faq-blue-vs-high-gear",
    category: "gear",
    categoryLabel: "Trang bị & Ngọc",
    question: "Nên mặc đồ phẩm cao lệch dòng hay đồ phẩm thấp chuẩn dòng nền?",
    aliases: ["do lam", "pham mau", "dong nen", "chuyen dong", "micaela"],
    answer:
      "Luôn ưu tiên đồ chuẩn Dòng Nền (dòng ngay dưới chỉ số chính — ví dụ Tinh Thông Nguyên Tố cho Thuật Sĩ): đồ phẩm Lam chuẩn dòng vẫn mạnh hơn đồ phẩm cao lệch dòng. Ngoài ra Chuyển Dòng cùng mùa tại thợ rèn Micaela là MIỄN PHÍ.",
    relatedHref: "/mechanics",
    relatedLabel: "Xem Tầng 2 & Tầng 4 công thức",
  },
  {
    id: "faq-gear-5-set-trap",
    category: "gear",
    categoryLabel: "Trang bị & Ngọc",
    question: "Có nên cố đúc đủ bộ 5 món trang bị ở các phó bản trung gian không?",
    aliases: ["bo 5 mon", "manh trang bi", "ban nha dau gia", "3 vang 2 do"],
    answer:
      "KHÔNG! Đó là bẫy tài nguyên lớn. Ở phó bản trung gian chỉ giữ món tối thiểu đủ ngưỡng LC và bán mảnh dư lên Nhà Đấu Giá kiếm Dawnium. Ngay khi mở phó bản mới, mảnh cũ mất quyền giao dịch (chỉ rã được nguyên liệu). Chỉ đúc đủ bộ (3 Vàng + 2 Đỏ) ở phó bản cuối mùa.",
    relatedHref: "/roadmap",
    relatedLabel: "Xem quy tắc Trang bị & Phó bản",
  },
  {
    id: "faq-obsidian-vs-ruby",
    category: "gear",
    categoryLabel: "Trang bị & Ngọc",
    question: "Đá Hắc Diện và Hồng Ngọc nên chọn viên nào? Mẹo nâng Ngọc Aqualis là gì?",
    aliases: ["da hac dien", "hong ngoc", "ngoc", "pity building", "tich bao hiem"],
    answer:
      "Mỗi bậc ngọc tăng sức mạnh ~1,5x nên 1 viên Hồng Ngọc cao hơn 1 bậc LUÔN vượt trội Đá Hắc Diện thấp bậc (Đá Hắc Diện chỉ nhỉnh hơn khi cùng bậc, ví dụ ở T12). Khi nâng Ngọc Aqualis, hãy áp dụng mẹo Tích Bảo Hiểm (Pity Building): đập ngọc rẻ cùng bậc lên sát 100% bảo hiểm rồi mới chuyển sang đập ngọc đắt tiền.",
    relatedHref: "/mechanics",
    relatedLabel: "Xem quy luật Bậc Ngọc 1,5x",
  },
  // Pets & Companions
  {
    id: "faq-pet-slots",
    category: "pets",
    categoryLabel: "Ảo Thú & Đồng Hành",
    question: "Cách sắp xếp 4 ô Ảo Thú (Fantomon) và nên tích Tinh Thể đổi con nào?",
    aliases: ["ao thu", "fantomon", "nyxarchon", "pandarial", "o chinh"],
    answer:
      "Ô 1 cho 100% chỉ số, Ô 2–4 cho 50%, dự bị cho 20%. Lưu ý: pet ra trận KHÔNG cần đặt ở Ô 1 (đặt con chỉ số cao nhất vào Ô 1). Nâng đều Top 4 con cao nhất. Mục tiêu tích 60–120 Tinh Thể hàng đầu cho DPS là Nyxarchon (-30% Thủ Boss), tiếp theo là Pandarial (giảm hồi chiêu Kỹ Thuật) hoặc Aegiswing (nếu cần sinh tồn/Kỵ Sĩ).",
    relatedHref: "/database?tab=fantomons",
    relatedLabel: "Xem bảng xếp hạng Ảo Thú",
  },
  {
    id: "faq-companion-levels",
    category: "pets",
    categoryLabel: "Ảo Thú & Đồng Hành",
    question: "Thứ tự nâng cấp Đồng Hành như thế nào cho hiệu quả nhất?",
    aliases: ["dong hanh", "companion", "cap 20", "cap 50", "qua tang"],
    answer:
      "Nâng TẤT CẢ Đồng Hành lên Cấp 20 trước (mở Tăng/Giảm ST toàn tài khoản), sau đó tập trung đẩy nhóm khớp hệ lên Cấp 50 (mở Chí Mạng / Chính Xác / Chặn) → Cấp 70 → Cấp 100. Luôn kiểm tra quà yêu thích trước khi tặng và tuyệt đối không ép con lệch hệ lên Lv 60 chỉ để lấy Skin.",
    relatedHref: "/database?tab=companions",
    relatedLabel: "Xem mốc Đồng Hành",
  },
  // Events & Resources
  {
    id: "faq-stop-stellatie",
    category: "events",
    categoryLabel: "Sự kiện & Tài nguyên",
    question: "Khi nào phải dừng quay Đá Ước Nguyện (Stellatie) và Vé Mảnh Kỹ Năng?",
    aliases: ["dung quay", "stellatie", "da uoc nguyen", "ve manh ky nang", "gacha skill"],
    answer:
      "Ngay khi chạm mốc Tổng cấp nghề 48 & Cấp nghề T2 đạt 16 thì DỪNG XẢ Stellatie ngay lập tức (chỉ quay 10 lượt miễn phí/ngày). Tích toàn bộ Stellatie, Covenite & Vé Mảnh Kỹ Năng chờ lên Cấp 82 Aqualis chuyển chức T3 để xả lấy chiêu T3 như Divine Wrath (giữ meta ~300 ngày).",
    relatedHref: "/tools",
    relatedLabel: "Kiểm tra mốc 48/16 trên Công cụ",
  },
  {
    id: "faq-grand-treasure",
    category: "events",
    categoryLabel: "Sự kiện & Tài nguyên",
    question: "Sự kiện Bí Bảo Đại Tác Chiến nên xả từng tuần hay tích trữ? Chọn quà tầng nào?",
    aliases: ["bi bao", "grand treasure hunt", "3240", "aurodrasil", "tuong than may man"],
    answer:
      "Năng lượng Aurodrasil được BẢO LƯU qua các chu kỳ. Tuyệt đối KHÔNG xả lẻ nếu chưa gom đủ ~3.240 Năng Lượng để dọn trọn Tầng 1 → Tầng 5 trong 1 lần. Chọn quà: Tầng 1 Thức Ăn Pet → Tầng 2 Quà Đồng Hành → Tầng 3 Gỗ & Đá → Tầng 4 Huy Hiệu Cổ Vật / Dây Kết Duyên (KHÔNG đổi Stellatie) → Tầng 5 Ô Trái Cùng săn Tượng Thần May Mắn hoặc Đá Nguyên Thủy.",
    relatedHref: "/database?tab=events",
    relatedLabel: "Xem bảng quà 5 tầng Bí Bảo",
  },
  {
    id: "faq-fate-fruits-relics",
    category: "events",
    categoryLabel: "Sự kiện & Tài nguyên",
    question: "Trái Định Mệnh nên giữ bao nhiêu và khi nào đổi vùng quay Cổ Vật?",
    aliases: ["trai dinh menh", "lucky bingo", "quay co vat", "50 70"],
    answer:
      "Luôn giữ tối thiểu 200–300 Trái Định Mệnh cho sự kiện Lucky Bingo. Khi quay Cổ Vật, đạt 50–70% bộ sưu tập vương quốc hiện tại mới chuyển sang vùng mới.",
    relatedHref: "/database?tab=relics",
    relatedLabel: "Xem chiến thuật Cổ Vật & Bảo Vật",
  },
  {
    id: "faq-dawnium-molly",
    category: "events",
    categoryLabel: "Sự kiện & Tài nguyên",
    question: "Cần giữ tối thiểu bao nhiêu Dawnium và nên mua gì ở Shop Hỗn Độn?",
    aliases: ["dawnium", "keo molly", "shop hon don", "lo ren nguyen thuy"],
    answer:
      "Luôn giữ sẵn quỹ ≥ 3.000 Dawnium để săn Kèo Molly giảm 40–50% tại nhà bạn bè/bang hội (tối đa 10 lượt/tuần; mua ở nhà mình không trừ lượt). Tại Shop Hỗn Độn chỉ mua duy nhất Lò Rèn Nguyên Thủy lên bậc Bất Tử.",
    relatedHref: "/database?tab=events",
    relatedLabel: "Xem quy tắc Cửa hàng",
  },
  // Spending & Skins
  {
    id: "faq-best-packs",
    category: "spending",
    categoryLabel: "Nạp tiền & Skin",
    question: "Nếu nạp nhẹ thì gói nào đáng tiền nhất (ROI cao nhất)?",
    aliases: ["nap tien", "goi nap", "the thang", "quy ao khe", "roi"],
    answer:
      "Top 3 đáng mua nhất: #1 Thẻ Tháng (ROI 98/100 — 6.000 KC khóa/tháng + tốc độ EXP/AFK), #2 Quỹ Ảo Khế mở ở Lv 50 (ROI 92/100 — 176 vé Ảo Thú để gom Nyxarchon), #3 Gói Khởi Đầu / Gói Mở Map 6 CNY (ROI 86/100). Tránh các gói tuần thường và pop-up tài nguyên lẻ.",
    relatedHref: "/mechanics",
    relatedLabel: "Xem bảng xếp hạng ROI Top 5",
  },
  {
    id: "faq-skins-worth",
    category: "spending",
    categoryLabel: "Nạp tiền & Skin",
    question: "Ngoại Trang (Skin / Ảo Trang) có tăng nhiều Lực Chiến không? Có nên mua?",
    aliases: ["skin", "ngoai trang", "ao trang", "thoi trang"],
    answer:
      "KHÔNG đáng chi tiền nếu mục tiêu là tối ưu sát thương đánh Boss. Ngoại trang Đồng Hành Lv 60 cộng 0% chỉ số (ROI 5/100), còn Thời Trang mua trực tiếp cộng chỉ số rất nhỏ (ROI 18/100). F2P & nạp nhẹ nên nhận skin miễn phí qua sự kiện Collab hoặc Nhà Đấu Giá.",
    relatedHref: "/mechanics",
    relatedLabel: "Xem đánh giá chi tiết Skin",
  },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { id: "g-stellatie", vi: "Đá Ước Nguyện", en: "Stellatie", aliases: ["quay skill", "gacha ky nang"], meaning: "Đá dùng quay kỹ năng nghề; dừng xả ngay khi đạt Tổng nghề 48 & T2 cấp 16." },
  { id: "g-fantomon", vi: "Ảo Thú", en: "Fantomon", aliases: ["pet", "thu cung"], meaning: "Hệ thống thú cưng mở ở Cấp 50 (Ô 1: 100%, Ô 2–4: 50%, dự bị: 20%)." },
  { id: "g-relic", vi: "Cổ Vật", en: "Relic / Artifact", aliases: ["cong huong", "bo suu tap"], meaning: "Vật phẩm cộng chỉ số vĩnh viễn xuyên mùa; dồn 4 ô Cộng Hưởng 1 nguyên tố duy nhất." },
  { id: "g-treasure", vi: "Bảo Vật Đặc Biệt", en: "Special Treasure", aliases: ["tuong than may man", "da nguyen thuy"], meaning: "Bảo vật độc quyền Tầng 5 Bí Bảo Đại Tác Chiến (Lucky Statue, Primal Gem)." },
  { id: "g-cinder", vi: "Rặng Núi Tro Tàn", en: "Cinder Ridge", aliases: ["t2", "map t2"], meaning: "Khu vực giai đoạn T2 (Cấp 44–81)." },
  { id: "g-aqualis", vi: "Aqualis (Hầm Ngục Biển)", en: "Aqualis IX", aliases: ["t3", "map t3"], meaning: "Khu vực giai đoạn T3 mở chuyển chức bậc 3 ở Cấp 82." },
  { id: "g-loong", vi: "Loong Haven (Mùa 2)", en: "Loong Haven", aliases: ["t4", "season 2"], meaning: "Khu vực Mùa 2 mở chuyển chức bậc 4 ở Cấp 106 (~Ngày 47)." },
  { id: "g-gth", vi: "Bí Bảo Đại Tác Chiến", en: "Grand Treasure Hunt", aliases: ["bi bao", "3240", "aurodrasil"], meaning: "Sự kiện chu kỳ 2–3 tuần, bảo lưu năng lượng Aurodrasil để gom ~3.240 dọn trọn 5 tầng." },
  { id: "g-dawnium", vi: "Dawnium", en: "Dawnium", aliases: ["kim cuong", "quy 3000"], meaning: "Tiền tệ quý dùng mua lượt Phó Bản Ngày, Bí Cảnh và săn Kèo Molly (giữ quỹ ≥ 3.000)." },
  { id: "g-molly", vi: "Kèo Molly", en: "Molly's Deal", aliases: ["shop ban be", "giam 50%"], meaning: "Cửa hàng ưu đãi giảm 40–50% ở nhà bạn bè/bang hội (tối đa 10 lượt/tuần)." },
  { id: "g-pity", vi: "Tích Bảo Hiểm Ngọc", en: "Pity Building", aliases: ["dap ngoc", "ngoc aqualis"], meaning: "Mẹo đập ngọc rẻ cùng bậc lên sát 100% bảo hiểm rồi mới chuyển sang đập ngọc đắt tiền." },
  { id: "g-transfer", vi: "Chuyển Dòng Miễn Phí", en: "Stat Transfer (Micaela)", aliases: ["micaela", "tho ren"], meaning: "Chuyển dòng chỉ số trang bị cùng mùa miễn phí tại thợ rèn Micaela." },
  { id: "g-ct", vi: "Lượt Hành Động (CT)", en: "Combat Turns (CT)", aliases: ["spd", "toc do"], meaning: "Tổng số lượt nhân vật ra đòn trong 50 hiệp, phụ thuộc tỷ lệ SPD so với Boss." },
  { id: "g-cart", vi: "Xe Đẩy Tài Nguyên", en: "Cart", aliases: ["go da", "afk"], meaning: "Nguồn sản xuất tài nguyên ngoại tuyến — luôn giữ Gỗ & Đá vượt 10–15 cấp." },
];
