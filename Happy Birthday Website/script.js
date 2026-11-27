/**
 * Happy Birthday Website — Architectural Interactive Engine (v3.0)
 * - 6-language full reactive i18n (vi, en, th, zh, ja, es)
 * - Delta-time 60-120FPS Canvas Confetti + Offscreen-Sprite Fireworks + True RAF Sleep
 * - Native <dialog> Personalizer + XSS-safe Guestbook + Offline Photo Booth PNG Studio
 * - Synced Motion Pause with Daily_Websites Museum
 */

if (window.self !== window.top) {
  document.documentElement.dataset.embedded = 'true';
}

const MOTION_KEY = 'daily_websites_museum_motion_v4';
const LIKED_WISHES_KEY = 'birthday_liked_wishes_v2';

// ============================================================================
// 1. Multilingual i18n Dictionaries (6 Languages — Clean Architectural Copy)
// ============================================================================
const translations = {
  vi: {
    pageTitle: "Birthday Magic — Chúc Mừng Sinh Nhật",
    navMuseum: "Bảo tàng",
    navMotionPause: "Dừng motion",
    navMotionResume: "Bật motion",
    navSfxOn: "SFX: Bật",
    navSfxOff: "SFX: Tắt",
    navBrand: "Birthday Magic",
    navMusic: "Nhạc",
    navPersonalize: "Tạo thiệp riêng",
    recipientDefault: "Ngày đặc biệt của bạn",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "Chúc mừng sinh nhật bạn thân yêu!",
    cakeAgeDefault: "Tuổi mới rực rỡ",
    candleInst: "Chạm vào từng ngọn nến (hoặc dùng phím) để thổi tắt!",
    btnBlowAll: "Thổi tất cả nến",
    btnRelight: "Thắp lại nến",
    btnMicBlow: "Thổi bằng Mic",
    btnMicListening: "Đang nghe tiếng thổi...",
    revealTitle: "Điều ước đã được gửi đến vũ trụ!",
    revealText: "Chúc cho mọi ước mơ tươi đẹp nhất của bạn trong tuổi mới đều biến thành hiện thực rực rỡ!",
    heroScroll: "Mở hộp quà sinh nhật",
    giftBadge: "Món quà bất ngờ",
    giftTitle: "Hộp Quà Kỳ Diệu Dành Cho Bạn",
    giftDesc: "Một điều đặc biệt được gói ghém riêng cho ngày sinh nhật của bạn. Hãy chạm vào hộp quà để mở nhé!",
    giftTapHint: "Chạm vào đây để mở quà!",
    giftCongratsTitle: "Chúc Bạn Tuổi Mới Đại Cát!",
    giftCongratsBody: "Thêm một tuổi mới là thêm vô vàn cơ hội rực rỡ, niềm vui bất tận và những chuyến hành trình phi thường. Luôn tỏa sáng nhé!",
    giftSignature: "Gửi trọn yêu thương",
    giftRewrap: "Gói quà lại",
    wishTitle: "Lời Chúc Sinh Nhật Trọn Vẹn",
    wishText1: "Chúc bạn có một ngày sinh nhật thật rực rỡ, ấm áp và ngập tràn nụ cười hạnh phúc! Hy vọng mọi dự định ấp ủ, mọi ước mơ của bạn trong tuổi mới đều sẽ đơm hoa kết trái ngọt ngào.",
    wishText2: "Cảm ơn bạn vì đã luôn là một người tuyệt vời, mang đến nguồn năng lượng tích cực cho tất cả mọi người xung quanh. Chúc bạn một năm mới an khang, vững bước và chạm đến đỉnh cao mới!",
    wishFromLabel: "Người gửi lời chúc:",
    wishFromDefault: "Những người bạn thân thiết",
    memoryBadge: "Phẩm chất & Kỷ niệm",
    memoryTitle: "Những Phẩm Chất Tuyệt Vời Của Bạn",
    mem1Title: "Luôn Vui Vẻ",
    mem1Text: "Nụ cười rạng rỡ của bạn xua tan mọi mệt mỏi và làm bừng sáng mọi khoảnh khắc.",
    mem2Title: "Bản Lĩnh & Kiên Cường",
    mem2Text: "Bạn luôn vững vàng, dũng cảm vượt qua mọi thử thách trên bước đường cuộc sống.",
    mem3Title: "Trái Tim Ấm Áp",
    mem3Text: "Sự chân thành và lòng tốt của bạn luôn sưởi ấm, lan tỏa tình yêu thương đến mọi người.",
    mem4Title: "Tài Năng & Sáng Tạo",
    mem4Text: "Bạn thông minh, tài hoa và có tiềm năng to lớn hơn cả những gì bạn nghĩ.",
    mem5Title: "Đáng Tin Cậy",
    mem5Text: "Một người bạn chân thành, luôn kề vai sát cánh và sẵn sàng chia sẻ khi cần.",
    mem6Title: "Quyết Tâm & Đam Mê",
    mem6Text: "Ngọn lửa nhiệt huyết luôn dẫn đường để bạn chinh phục những đỉnh cao mới.",
    boothTitle: "Khung Ảnh Kỷ Niệm Sinh Nhật",
    boothDesc: "Tải ảnh của bạn hoặc dùng mẫu sẵn có để tạo khung kỷ niệm và xuất PNG offline!",
    boothChoosePhoto: "Chọn ảnh kỷ niệm",
    boothFrameStyle: "Chọn kiểu khung:",
    boothStickerLabel: "Dán huy hiệu (chạm để thêm, kéo để di chuyển):",
    boothClearStickers: "Xóa nhãn",
    boothSavePhoto: "Tải ảnh về máy",
    guestbookBadge: "Sổ lưu bút online",
    guestbookTitle: "Bức Tường Lời Chúc Sinh Nhật",
    guestbookDesc: "Hãy gửi tặng một lời chúc ngọt ngào để cùng lưu lại dấu ấn cho ngày đặc biệt này nhé!",
    guestFormName: "Tên của bạn:",
    guestFormEmoji: "Dấu ấn thiệp:",
    guestFormMsg: "Lời chúc sinh nhật:",
    guestThemeColor: "Màu thiệp:",
    guestSubmitBtn: "Gửi lời chúc ngay",
    musicBadge: "Giai điệu sinh nhật",
    musicTitle: "Studio Âm Nhạc & Tiệc Tùng",
    musicSelectLabel: "Giai điệu biểu diễn:",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "Phát nhạc mừng sinh nhật",
    btnMusicStop: "Dừng phát nhạc",
    sfxHeading: "Bàn Phím Tiếng Động Tiệc Tùng:",
    sfxHorn: "Kèn tiệc",
    sfxPop: "Nổ bóng",
    sfxCheers: "Vỗ tay & reo hò",
    sfxChimes: "Chuông phép thuật",
    footerFireworks: "Bắn pháo hoa rực rỡ!",
    footerText: "Chế tác với niềm vui mừng sinh nhật và chuẩn mực Web hiện đại",
    modalTitle: "Tạo Thiệp Sinh Nhật Tặng Bạn Bè",
    modalIntro: "Nhập thông tin người nhận để tạo link thiệp sinh nhật độc quyền và gửi tặng ngay!",
    modalLabelRecipient: "Tên người nhận:",
    modalLabelAge: "Số tuổi (tùy chọn):",
    modalLabelSender: "Tên người gửi (bạn):",
    modalLabelPresets: "Chọn mẫu lời chúc nhanh:",
    modalPresetWarm: "Ấm áp",
    modalPresetFunny: "Hài hước",
    modalPresetInspire: "Truyền cảm hứng",
    modalPresetRomantic: "Lãng mạn",
    modalLabelMsg: "Lời chúc riêng biệt:",
    modalLabelShareLink: "Đường dẫn chia sẻ thiệp:",
    modalBtnCopy: "Sao chép",
    modalBtnPreview: "Xem trước ngay",
    modalBtnCopyShare: "Sao chép & Gửi tặng",
    toastLinkCopied: "Đã sao chép liên kết thiệp chúc mừng!",
    toastWishSent: "Lời chúc của bạn đã xuất hiện trên tường!",
    toastCandlesBlown: "Tuyệt vời! Tất cả nến đã được thổi tắt!",
    toastPhotoSaved: "Đã xuất khung ảnh kỷ niệm PNG thành công!",
    recipientSpecial: "Dành riêng cho {name}",
    ageSuffix: "Tuổi",
    toastCardApplied: "Đã áp dụng thiệp sinh nhật của bạn!",
    toastCandlesRelit: "Nến đã được thắp sáng lại!",
    toastMicReady: "Micro đã sẵn sàng! Hãy thổi vào micro thiết bị!",
    toastMicDenied: "Không thể truy cập micro. Bạn có thể chạm nến để thổi!",
    toastSoundOn: "Âm thanh đã bật!",
    toastSoundOff: "Đã tắt âm thanh!",
    guestTileSubtitle: "Lời chúc sinh nhật"
  },
  en: {
    pageTitle: "Birthday Magic — Happy Birthday",
    navMuseum: "Museum",
    navMotionPause: "Pause motion",
    navMotionResume: "Resume motion",
    navSfxOn: "SFX: On",
    navSfxOff: "SFX: Off",
    navBrand: "Birthday Magic",
    navMusic: "Music",
    navPersonalize: "Create Card",
    recipientDefault: "Your Special Day",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "Wishing you a wonderful birthday, dear friend!",
    cakeAgeDefault: "Glorious New Age",
    candleInst: "Tap or focus each candle to blow it out!",
    btnBlowAll: "Blow All Candles",
    btnRelight: "Relight Candles",
    btnMicBlow: "Blow with Mic",
    btnMicListening: "Listening for blow...",
    revealTitle: "Your wish has been sent to the stars!",
    revealText: "May all your brightest dreams and fondest wishes come true in your new year of life!",
    heroScroll: "Open Birthday Gift",
    giftBadge: "Surprise Gift",
    giftTitle: "A Magical Gift Just For You",
    giftDesc: "Something truly special has been wrapped with care for your birthday. Tap the box to unwrap it!",
    giftTapHint: "Tap here to open gift!",
    giftCongratsTitle: "Wishing You Boundless Joy!",
    giftCongratsBody: "Another year means endless bright opportunities, cheerful moments, and extraordinary adventures. Keep shining bright!",
    giftSignature: "With all my love",
    giftRewrap: "Rewrap Gift",
    wishTitle: "Heartfelt Birthday Wishes",
    wishText1: "Wishing you a vibrant, joyful, and laughter-filled birthday! May every goal you cherish and every dream you dream bear the sweetest fruit in the year ahead.",
    wishText2: "Thank you for always being such an amazing person and spreading warmth and positivity wherever you go. Wishing you health, happiness, and great success!",
    wishFromLabel: "Sent with love from:",
    wishFromDefault: "Your Dearest Friends",
    memoryBadge: "Virtues & Memories",
    memoryTitle: "Wonderful Qualities About You",
    mem1Title: "Always Cheerful",
    mem1Text: "Your glowing smile brightens every day and lifts the spirits of everyone around you.",
    mem2Title: "Brave & Resilient",
    mem2Text: "You stand tall, courageous, and unwavering through every curveball life throws.",
    mem3Title: "Warmhearted",
    mem3Text: "Your kindness and gentle sincerity bring comfort and love to all who know you.",
    mem4Title: "Talented & Creative",
    mem4Text: "You are brilliant, artistic, and capable of achieving far more than you realize.",
    mem5Title: "Dependable",
    mem5Text: "A loyal and steadfast friend who always stands by side when needed most.",
    mem6Title: "Passionate & Driven",
    mem6Text: "Your energetic drive and determination inspire everyone to chase greatness.",
    boothTitle: "Birthday Memory Photo Booth",
    boothDesc: "Upload your photo or customize the built-in keepsake card and export PNG offline!",
    boothChoosePhoto: "Choose Photo",
    boothFrameStyle: "Choose Frame Style:",
    boothStickerLabel: "Add Badges (tap to place, drag to position):",
    boothClearStickers: "Clear Badges",
    boothSavePhoto: "Export PNG",
    guestbookBadge: "Online Guestbook",
    guestbookTitle: "Birthday Wishes Wall",
    guestbookDesc: "Leave a warm, funny, or celebratory message to commemorate this special day!",
    guestFormName: "Your Name:",
    guestFormEmoji: "Card Crest:",
    guestFormMsg: "Your Birthday Wish:",
    guestThemeColor: "Card Theme:",
    guestSubmitBtn: "Post Wish Now",
    musicBadge: "Celebration Tunes",
    musicTitle: "Music & Sound Studio",
    musicSelectLabel: "Melody to Perform:",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "Play Birthday Song",
    btnMusicStop: "Stop Music",
    sfxHeading: "Party Sound Effects Board:",
    sfxHorn: "Party Horn",
    sfxPop: "Balloon Pop",
    sfxCheers: "Applause & Cheers",
    sfxChimes: "Magic Chimes",
    footerFireworks: "Launch Grand Fireworks!",
    footerText: "Crafted with architectural care and celebration joy",
    modalTitle: "Create a Personalized Birthday Card",
    modalIntro: "Enter recipient details to generate an exclusive birthday link to share instantly!",
    modalLabelRecipient: "Recipient Name:",
    modalLabelAge: "Age (Optional):",
    modalLabelSender: "Sender Name (You):",
    modalLabelPresets: "Quick Wish Templates:",
    modalPresetWarm: "Warm",
    modalPresetFunny: "Funny",
    modalPresetInspire: "Inspiring",
    modalPresetRomantic: "Romantic",
    modalLabelMsg: "Custom Message:",
    modalLabelShareLink: "Shareable Card URL:",
    modalBtnCopy: "Copy",
    modalBtnPreview: "Preview Now",
    modalBtnCopyShare: "Copy & Share Link",
    toastLinkCopied: "Birthday card link copied to clipboard!",
    toastWishSent: "Your wish has been pinned to the wall!",
    toastCandlesBlown: "Hooray! All candles are blown out!",
    toastPhotoSaved: "Photo keepsake PNG exported successfully!",
    recipientSpecial: "Special Day for {name}",
    ageSuffix: "Years",
    toastCardApplied: "Personalized birthday card applied!",
    toastCandlesRelit: "Candles relit!",
    toastMicReady: "Microphone ready! Blow into your mic!",
    toastMicDenied: "Microphone access denied. Tap candles to blow!",
    toastSoundOn: "Sound effects enabled!",
    toastSoundOff: "Sound effects muted!",
    guestTileSubtitle: "Birthday Wish"
  },
  th: {
    pageTitle: "Birthday Magic — สุขสันต์วันเกิด",
    navMuseum: "พิพิธภัณฑ์",
    navMotionPause: "หยุดภาพเคลื่อนไหว",
    navMotionResume: "เล่นภาพเคลื่อนไหว",
    navSfxOn: "SFX: เปิด",
    navSfxOff: "SFX: ปิด",
    navBrand: "Birthday Magic",
    navMusic: "เสียงเพลง",
    navPersonalize: "สร้างการ์ดส่วนตัว",
    recipientDefault: "วันพิเศษของเธอ",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "สุขสันต์วันเกิดเพื่อนรัก ขอให้มีความสุขที่สุด!",
    cakeAgeDefault: "ปีใหม่แสนสดใส",
    candleInst: "แตะที่เทียนแต่ละเล่มเพื่อเป่า!",
    btnBlowAll: "เป่าเทียนทั้งหมด",
    btnRelight: "จุดเทียนใหม่",
    btnMicBlow: "เป่าด้วยไมโครโฟน",
    btnMicListening: "กำลังฟังเสียงเป่า...",
    revealTitle: "คำอธิษฐานถูกส่งไปยังดวงดาวแล้ว!",
    revealText: "ขอให้ทุกความฝันและความปรารถนาอันงดงามของเธอเป็นจริงในวัยใหม่นี้!",
    heroScroll: "เปิดกล่องของขวัญ",
    giftBadge: "ของขวัญเซอร์ไพรส์",
    giftTitle: "กล่องของขวัญมหัศจรรย์สำหรับเธอ",
    giftDesc: "สิ่งพิเศษถูกห่อไว้ด้วยความรักเพื่อวันเกิดของเธอ แตะที่กล่องเพื่อเปิดดูเลย!",
    giftTapHint: "แตะที่นี่เพื่อเปิดของขวัญ!",
    giftCongratsTitle: "ขอให้มีความสุขและโชคดีตลอดไป!",
    giftCongratsBody: "อายุเพิ่มขึ้นอีกหนึ่งปี นำพาโอกาสใหม่ๆ ความสุขที่ไม่มีที่สิ้นสุด และการเดินทางอันแสนวิเศษมาสู่เธอ!",
    giftSignature: "ด้วยรักและปรารถนาดี",
    giftRewrap: "ห่อของขวัญใหม่",
    wishTitle: "คำอวยพรอันแสนอบอุ่น",
    wishText1: "ขอให้เธอมีวันเกิดที่เต็มไปด้วยรอยยิ้ม ความสุข และความสนุกสนาน ขอให้ทุกเป้าหมายที่ตั้งใจไว้ประสบความสำเร็จอย่างงดงาม",
    wishText2: "ขอบคุณที่เป็นเพื่อนที่ยอดเยี่ยมและสร้างพลังบวกให้ทุกคนรอบข้างเสมอ ขอให้มีสุขภาพแข็งแรง มีความสุข และร่ำรวยความรัก!",
    wishFromLabel: "ส่งคำอวยพรจาก:",
    wishFromDefault: "เพื่อนรักของเธอ",
    memoryBadge: "คุณค่าและความทรงจำ",
    memoryTitle: "สิ่งที่ยอดเยี่ยมเกี่ยวกับเธอ",
    mem1Title: "ร่าเริงเสมอ",
    mem1Text: "รอยยิ้มของเธอทำให้ทุกวันสดใสและอบอุ่นหัวใจเสมอ",
    mem2Title: "เข้มแข็งและกล้าหาญ",
    mem2Text: "เธอพร้อมเผชิญหน้าและก้าวผ่านทุกอุปสรรคได้อย่างสง่างาม",
    mem3Title: "ใจดีและอบอุ่น",
    mem3Text: "ความเมตตาและหัวใจอันอบอุ่นของเธอเป็นดั่งแสงสว่างให้คนรอบข้าง",
    mem4Title: "มีพรสวรรค์สูง",
    mem4Text: "เธอฉลาด มีความคิดสร้างสรรค์ และมีความสามารถมากกว่าที่คิด",
    mem5Title: "น่าเชื่อถือ",
    mem5Text: "เป็นเพื่อนแท้ที่อยู่เคียงข้างเสมอเมื่อต้องการกำลังใจ",
    mem6Title: "มุ่งมั่นและตั้งใจ",
    mem6Text: "ความหลงใหลในสิ่งที่ทำจะนำพาเธอไปสู่ความสำเร็จอันยิ่งใหญ่",
    boothTitle: "บูธภาพถ่ายความทรงจำ",
    boothDesc: "อัปโหลดภาพถ่ายของเธอเพื่อสร้างกรอบภาพที่ระลึกแบบออฟไลน์!",
    boothChoosePhoto: "เลือกรูปภาพ",
    boothFrameStyle: "เลือกสไตล์กรอบ:",
    boothStickerLabel: "ตราสัญลักษณ์ (แตะเพื่อวาง ลากเพื่อย้าย):",
    boothClearStickers: "ลบตรา",
    boothSavePhoto: "บันทึกภาพ PNG",
    guestbookBadge: "สมุดอวยพรออนไลน์",
    guestbookTitle: "กำแพงคำอวยพรวันเกิด",
    guestbookDesc: "เขียนข้อความอวยพรอันอบอุ่นเพื่อร่วมฉลองวันพิเศษนี้!",
    guestFormName: "ชื่อของคุณ:",
    guestFormEmoji: "ตราประจำการ์ด:",
    guestFormMsg: "คำอวยพรวันเกิด:",
    guestThemeColor: "โทนสีการ์ด:",
    guestSubmitBtn: "ส่งคำอวยพรทันที",
    musicBadge: "บทเพลงเฉลิมฉลอง",
    musicTitle: "สตูดิโอเสียงเพลงและปาร์ตี้",
    musicSelectLabel: "ทำนองเพลงที่ต้องการบรรเลง:",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "เล่นเพลงวันเกิด",
    btnMusicStop: "หยุดเพลง",
    sfxHeading: "แป้นเสียงเอฟเฟกต์ปาร์ตี้:",
    sfxHorn: "แตรปาร์ตี้",
    sfxPop: "ลูกโป่งแตก",
    sfxCheers: "ปรบมือและส่งเสียงเชียร์",
    sfxChimes: "เสียงกระดิ่งเวทมนตร์",
    footerFireworks: "จุดพลุดอกไม้ไฟสุดอลังการ!",
    footerText: "สร้างด้วยความประณีตและความสุขในวันเกิด",
    modalTitle: "สร้างการ์ดวันเกิดส่งให้เพื่อน",
    modalIntro: "กรอกข้อมูลเพื่อสร้างลิงก์การ์ดวันเกิดสุดพิเศษและส่งต่อได้ทันที!",
    modalLabelRecipient: "ชื่อผู้รับ:",
    modalLabelAge: "อายุ (ไม่บังคับ):",
    modalLabelSender: "ชื่อผู้ส่ง (คุณ):",
    modalLabelPresets: "ข้อความสำเร็จรูป:",
    modalPresetWarm: "อบอุ่น",
    modalPresetFunny: "สนุกสนาน",
    modalPresetInspire: "สร้างแรงบันดาลใจ",
    modalPresetRomantic: "โรแมนติก",
    modalLabelMsg: "คำอวยพรพิเศษ:",
    modalLabelShareLink: "ลิงก์แชร์การ์ดวันเกิด:",
    modalBtnCopy: "คัดลอก",
    modalBtnPreview: "ดูตัวอย่าง",
    modalBtnCopyShare: "คัดลอกและแชร์",
    toastLinkCopied: "คัดลอกลิงก์การ์ดวันเกิดแล้ว!",
    toastWishSent: "ส่งคำอวยพรขึ้นกำแพงเรียบร้อยแล้ว!",
    toastCandlesBlown: "ยอดเยี่ยมมาก! เป่าเทียนดับหมดแล้ว!",
    toastPhotoSaved: "บันทึกภาพถ่าย PNG สำเร็จ!",
    recipientSpecial: "วันพิเศษสำหรับ {name}",
    ageSuffix: "ปี",
    toastCardApplied: "ใช้การ์ดวันเกิดของคุณเรียบร้อยแล้ว!",
    toastCandlesRelit: "จุดเทียนใหม่เรียบร้อยแล้ว!",
    toastMicReady: "ไมโครโฟนพร้อมแล้ว! เป่าใส่ไมโครโฟนได้เลย!",
    toastMicDenied: "ไม่สามารถเข้าถึงไมโครโฟนได้ แตะเทียนเพื่อเป่าแทนได้!",
    toastSoundOn: "เปิดเอฟเฟกต์เสียงแล้ว!",
    toastSoundOff: "ปิดเสียงแล้ว!",
    guestTileSubtitle: "คำอวยพรวันเกิด"
  },
  zh: {
    pageTitle: "Birthday Magic — 生日快乐",
    navMuseum: "博物馆",
    navMotionPause: "暂停动效",
    navMotionResume: "恢复动效",
    navSfxOn: "音效: 开",
    navSfxOff: "音效: 关",
    navBrand: "Birthday Magic",
    navMusic: "音乐",
    navPersonalize: "定制贺卡",
    recipientDefault: "属于你的特别日子",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "祝亲爱的朋友生日快乐，愿一切美好与你相伴！",
    cakeAgeDefault: "灿烂新岁",
    candleInst: "点击蜡烛把火焰吹灭吧！",
    btnBlowAll: "吹灭所有蜡烛",
    btnRelight: "重新点亮蜡烛",
    btnMicBlow: "麦克风吹气",
    btnMicListening: "正在聆听吹气声...",
    revealTitle: "愿望已传送至星空！",
    revealText: "愿你在新的一岁里，所有的梦想和美好期许都能如愿以偿！",
    heroScroll: "拆开生日礼物",
    giftBadge: "惊喜礼物",
    giftTitle: "为你准备的神秘礼物盒",
    giftDesc: "一份为你用心包装的专属生日惊喜，轻轻点击礼盒拆开它吧！",
    giftTapHint: "点击此处打开礼物！",
    giftCongratsTitle: "祝你新岁吉祥如意！",
    giftCongratsBody: "增长一岁意味着崭新的机遇、无尽的欢乐和未知的精彩旅程。愿你始终闪闪发光！",
    giftSignature: "献上满满的爱",
    giftRewrap: "重新打包礼物",
    wishTitle: "真挚美好的生日祝福",
    wishText1: "祝你度过一个充满欢笑、温馨而美妙的生日！愿你所有的努力都能开花结果，所有热爱都能如愿奔赴。",
    wishText2: "感谢你一直以来带给身边的温暖与正能量。愿你在新的一年里健康平安、幸福常在、步步生辉！",
    wishFromLabel: "祝福来自：",
    wishFromDefault: "你亲密的好友们",
    memoryBadge: "美好品质与回忆",
    memoryTitle: "关于你的闪光品质",
    mem1Title: "总是明媚开朗",
    mem1Text: "你灿烂的笑容能驱散所有阴霾，温暖身边的每一个人。",
    mem2Title: "坚韧勇敢",
    mem2Text: "无论面对怎样的生活考验，你始终坚强前行、无所畏惧。",
    mem3Title: "善良温暖",
    mem3Text: "你真挚的心灵如春风拂面，传递着爱意与善意。",
    mem4Title: "才华横溢",
    mem4Text: "你聪颖且富有创意，拥有超乎想象的无穷潜力。",
    mem5Title: "忠诚可靠",
    mem5Text: "你是一位值得信赖的挚友，在需要时总会默默陪伴。",
    mem6Title: "热忱执着",
    mem6Text: "对理想的执着追求将引领你跨越山海，到达辉煌彼岸。",
    boothTitle: "生日回忆照相馆",
    boothDesc: "上传照片或定制专属相框并离线导出 PNG 纪念卡！",
    boothChoosePhoto: "选择照片",
    boothFrameStyle: "相框风格：",
    boothStickerLabel: "徽章贴纸（点击添加，拖拽移动）：",
    boothClearStickers: "清除徽章",
    boothSavePhoto: "导出 PNG",
    guestbookBadge: "在线留言簿",
    guestbookTitle: "生日祝福墙",
    guestbookDesc: "留下你温馨而诚挚的祝福，一同铭记这一刻的欢聚与感动！",
    guestFormName: "你的称呼：",
    guestFormEmoji: "卡片印记：",
    guestFormMsg: "生日寄语：",
    guestThemeColor: "卡片主题：",
    guestSubmitBtn: "立即发布祝福",
    musicBadge: "庆典旋律",
    musicTitle: "音乐与欢庆工坊",
    musicSelectLabel: "演奏乐曲：",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "播放生日歌",
    btnMusicStop: "停止播放",
    sfxHeading: "派对氛围音效键盘：",
    sfxHorn: "派对号角",
    sfxPop: "气球爆破",
    sfxCheers: "掌声欢呼",
    sfxChimes: "魔法风铃",
    footerFireworks: "燃放盛大烟花！",
    footerText: "匠心制作与生日欢庆同行",
    modalTitle: "制作专属生日贺卡",
    modalIntro: "输入收件人姓名，一键生成专属生日链接分享给TA！",
    modalLabelRecipient: "寿星姓名：",
    modalLabelAge: "年龄（选填）：",
    modalLabelSender: "送祝福人（你）：",
    modalLabelPresets: "快速祝福模板：",
    modalPresetWarm: "温馨",
    modalPresetFunny: "幽默",
    modalPresetInspire: "励志",
    modalPresetRomantic: "浪漫",
    modalLabelMsg: "专属祝福内容：",
    modalLabelShareLink: "专属贺卡链接：",
    modalBtnCopy: "复制链接",
    modalBtnPreview: "立即预览",
    modalBtnCopyShare: "复制并发送",
    toastLinkCopied: "生日贺卡链接已成功复制到剪贴板！",
    toastWishSent: "你的祝福已成功上墙！",
    toastCandlesBlown: "太棒了！所有蜡烛都已吹灭！",
    toastPhotoSaved: "纪念照片 PNG 已成功导出保存！",
    recipientSpecial: "专属于 {name} 的特别日子",
    ageSuffix: "岁",
    toastCardApplied: "专属生日贺卡已应用！",
    toastCandlesRelit: "蜡烛已重新点亮！",
    toastMicReady: "麦克风已就绪！请朝设备麦克风吹气！",
    toastMicDenied: "无法访问麦克风。您可以点击蜡烛进行吹灭！",
    toastSoundOn: "音效已开启！",
    toastSoundOff: "音效已静音！",
    guestTileSubtitle: "生日寄语"
  },
  ja: {
    pageTitle: "Birthday Magic — お誕生日おめでとう",
    navMuseum: "ミュージアム",
    navMotionPause: "モーション停止",
    navMotionResume: "モーション再開",
    navSfxOn: "SFX: オン",
    navSfxOff: "SFX: オフ",
    navBrand: "Birthday Magic",
    navMusic: "音楽",
    navPersonalize: "カードを作成",
    recipientDefault: "あなたの特別な日",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "大切なあなたへ、心からお誕生日おめでとうございます！",
    cakeAgeDefault: "輝かしい新しい一年",
    candleInst: "ろうそくをタップして吹き消してね！",
    btnBlowAll: "全部吹き消す",
    btnRelight: "もう一度火をつける",
    btnMicBlow: "マイクで息を吹きかける",
    btnMicListening: "息の音を待機中...",
    revealTitle: "願いが星空へと届きました！",
    revealText: "あなたの新しい一年が、希望と笑顔と素晴らしい出会いで満ち溢れますように！",
    heroScroll: "プレゼントを開ける",
    giftBadge: "サプライズギフト",
    giftTitle: "あなたへ贈る魔法のギフトボックス",
    giftDesc: "あなたのために心を込めて包んだ贈り物です。箱をタップして開けてみましょう！",
    giftTapHint: "ここをタップして開封！",
    giftCongratsTitle: "素晴らしい一年になりますように！",
    giftCongratsBody: "新しい年齢のスタートは、新しい冒険とたくさんの幸福の始まりです。いつでもあなたらしく輝いてください！",
    giftSignature: "愛と感謝を込めて",
    giftRewrap: "もう一度包む",
    wishTitle: "心温まる誕生日のお祝い",
    wishText1: "笑顔と楽しさに満ちた素敵なお誕生日になりますように！思い描くすべての夢が最高の形で実を結びますように。",
    wishText2: "いつも周りを温かく照らし、元気を届けてくれてありがとう。健康で幸運に満ちた一年になりますように！",
    wishFromLabel: "送り主:",
    wishFromDefault: "大切な仲間たちより",
    memoryBadge: "素敵な魅力と思い出",
    memoryTitle: "あなたの素晴らしい魅力",
    mem1Title: "いつも明るい笑顔",
    mem1Text: "あなたの素敵な笑顔はみんなの一日をパッと明るくしてくれます。",
    mem2Title: "芯が強く前向き",
    mem2Text: "どんな壁に直面しても、いつも凛として乗り越えていく強さがあります。",
    mem3Title: "優しく温かい心",
    mem3Text: "思いやりと温もりで周囲の人々を優しく包み込んでくれます。",
    mem4Title: "豊かな才能",
    mem4Text: "あなたが思っている以上に聡明で、無限の可能性を秘めています。",
    mem5Title: "信頼できる存在",
    mem5Text: "困ったときにはいつも温かく寄り添ってくれるかけがえのない友です。",
    mem6Title: "情熱と挑戦心",
    mem6Text: "目標に向かってひたむきに進む姿はみんなに勇気を与えてくれます。",
    boothTitle: "思い出のフォトブース",
    boothDesc: "写真をアップロードして特製フレームとバッジでオフラインPNGを作成！",
    boothChoosePhoto: "写真を選択",
    boothFrameStyle: "フレーム選択:",
    boothStickerLabel: "バッジ（タップで追加、ドラッグで移動）:",
    boothClearStickers: "バッジを消去",
    boothSavePhoto: "PNGを保存",
    guestbookBadge: "オンライン寄せ書き",
    guestbookTitle: "バースデーメッセージボード",
    guestbookDesc: "温かいお祝いメッセージを届けて、特別な記念日を一緒に彩りましょう！",
    guestFormName: "お名前:",
    guestFormEmoji: "紋章:",
    guestFormMsg: "お祝いメッセージ:",
    guestThemeColor: "カード色:",
    guestSubmitBtn: "メッセージを投稿",
    musicBadge: "お祝いのメロディ",
    musicTitle: "音楽とパーティーのスタジオ",
    musicSelectLabel: "演奏するメロディ:",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "誕生日ソングを再生",
    btnMusicStop: "再生を停止",
    sfxHeading: "パーティー効果音キーボード:",
    sfxHorn: "パーティーホーン",
    sfxPop: "風船の破裂音",
    sfxCheers: "拍手と歓声",
    sfxChimes: "魔法のチャイム",
    footerFireworks: "豪華な花火を打ち上げる！",
    footerText: "喜びを込めて制作",
    modalTitle: "友達に贈るバースデーカードを作成",
    modalIntro: "お相手のお名前を入力して、専用の誕生日リンクを今すぐ作成・送信しましょう！",
    modalLabelRecipient: "主役のお名前:",
    modalLabelAge: "年齢（任意）:",
    modalLabelSender: "送り主（あなた）:",
    modalLabelPresets: "定型メッセージ:",
    modalPresetWarm: "温かい",
    modalPresetFunny: "楽しい",
    modalPresetInspire: "前向き",
    modalPresetRomantic: "ロマンチック",
    modalLabelMsg: "オリジナルメッセージ:",
    modalLabelShareLink: "共有用カードリンク:",
    modalBtnCopy: "コピー",
    modalBtnPreview: "プレビュー",
    modalBtnCopyShare: "コピーして送信",
    toastLinkCopied: "バースデーカードのリンクをコピーしました！",
    toastWishSent: "メッセージが掲示板に投稿されました！",
    toastCandlesBlown: "お見事！すべてのろうそくが吹き消されました！",
    toastPhotoSaved: "記念写真のPNG保存が完了しました！",
    recipientSpecial: "{name} の特別な日",
    ageSuffix: "歳",
    toastCardApplied: "バースデーカードを適用しました！",
    toastCandlesRelit: "ろうそくに再び火が灯りました！",
    toastMicReady: "マイクの準備完了！マイクに息を吹きかけてください！",
    toastMicDenied: "マイクへのアクセスが拒否されました。タップして吹き消せます！",
    toastSoundOn: "効果音をオンにしました！",
    toastSoundOff: "効果音をミュートしました！",
    guestTileSubtitle: "お祝いメッセージ"
  },
  es: {
    pageTitle: "Birthday Magic — Feliz Cumpleaños",
    navMuseum: "Museo",
    navMotionPause: "Pausar animación",
    navMotionResume: "Reanudar animación",
    navSfxOn: "SFX: Activo",
    navSfxOff: "SFX: Silencio",
    navBrand: "Birthday Magic",
    navMusic: "Música",
    navPersonalize: "Crear Tarjeta",
    recipientDefault: "Tu Día Especial",
    heroTitle: "Happy Birthday!",
    heroSubtitle: "¡Deseándote un maravilloso cumpleaños, querido amigo!",
    cakeAgeDefault: "Nueva Edad Brillante",
    candleInst: "¡Toca cada vela para apagar su llama!",
    btnBlowAll: "Apagar Todas las Velas",
    btnRelight: "Volver a Encender",
    btnMicBlow: "Soplar con Micrófono",
    btnMicListening: "Esperando soplido...",
    revealTitle: "¡Tu deseo ha sido enviado a las estrellas!",
    revealText: "¡Que todos tus hermosos sueños y aspiraciones se hagan realidad en este nuevo año de vida!",
    heroScroll: "Abrir Regalo",
    giftBadge: "Regalo Sorpresa",
    giftTitle: "Una Caja Mágica Solo Para Ti",
    giftDesc: "Algo muy especial ha sido envuelto con cariño para tu cumpleaños. ¡Toca la caja para abrirla!",
    giftTapHint: "¡Toca aquí para abrir!",
    giftCongratsTitle: "¡Te Deseo Infinita Alegría!",
    giftCongratsBody: "Un año más representa nuevas oportunidades brillantes, felicidad sin límites y aventuras extraordinarias. ¡Sigue brillando!",
    giftSignature: "Con todo mi cariño",
    giftRewrap: "Envolver de Nuevo",
    wishTitle: "Deseos Llenos de Amor",
    wishText1: "¡Te deseo un cumpleaños lleno de alegría, risas y momentos inolvidables! Que cada meta que anhelas florezca con éxito en los días por venir.",
    wishText2: "Gracias por ser una persona tan maravillosa y por iluminar la vida de quienes te rodean. ¡Te deseo mucha salud, amor y prosperidad!",
    wishFromLabel: "Con cariño de:",
    wishFromDefault: "Tus Queridos Amigos",
    memoryBadge: "Virtudes y Recuerdos",
    memoryTitle: "Tus Cualidades Extraordinarias",
    mem1Title: "Siempre Alegre",
    mem1Text: "Tu radiante sonrisa alegra cada instante y llena de energía positiva a todos.",
    mem2Title: "Valiente y Resiliente",
    mem2Text: "Siempre te mantienes firme y superas cada desafío con gran coraje.",
    mem3Title: "Corazón Bondadoso",
    mem3Text: "Tu ternura y sinceridad esparcen calidez y amor dondequiera que vas.",
    mem4Title: "Talentoso y Creativo",
    mem4Text: "Eres una persona brillante, ingeniosa y con un potencial mucho mayor de lo que imaginas.",
    mem5Title: "Digno de Confianza",
    mem5Text: "Un amigo leal que siempre está presente cuando más se le necesita.",
    mem6Title: "Apasionado y Decidido",
    mem6Text: "Tu entusiasmo constante te llevará a conquistar las cimas más altas.",
    boothTitle: "Cabina de Fotos y Recuerdos",
    boothDesc: "¡Sube tu foto o usa la postal integrada para exportar un recuerdo PNG sin conexión!",
    boothChoosePhoto: "Elegir Foto",
    boothFrameStyle: "Estilo de Marco:",
    boothStickerLabel: "Insignias (toca para añadir, arrastra para mover):",
    boothClearStickers: "Limpiar",
    boothSavePhoto: "Exportar PNG",
    guestbookBadge: "Libro de Visitas",
    guestbookTitle: "Muro de Felicitaciones",
    guestbookDesc: "¡Escribe un mensaje cariñoso para conmemorar este día tan especial!",
    guestFormName: "Tu Nombre:",
    guestFormEmoji: "Emblema:",
    guestFormMsg: "Mensaje de Cumpleaños:",
    guestThemeColor: "Color de Tarjeta:",
    guestSubmitBtn: "Publicar Felicitación",
    musicBadge: "Melodías Festivas",
    musicTitle: "Estudio de Música y Fiesta",
    musicSelectLabel: "Melodía a interpretar:",
    musicTrack1: "01 · Warm Music Box (C Major · Nostalgic)",
    musicTrack2: "02 · Velvet Midnight Jazz Swing (F Major)",
    musicTrack3: "03 · Golden Royal Brass Fanfare (G Major)",
    musicTrack4: "04 · Starlight Dream Lofi Synth (D Major)",
    musicTrack5: "05 · Neon Carnival Festival Pop (A Major)",
    btnMusicPlay: "Reproducir Canción",
    btnMusicStop: "Detener Música",
    sfxHeading: "Teclado de Efectos de Sonido:",
    sfxHorn: "Corneta de fiesta",
    sfxPop: "Explosión de globo",
    sfxCheers: "Aplausos y vítores",
    sfxChimes: "Campanadas mágicas",
    footerFireworks: "¡Lanzar Gran Espectáculo de Fuegos Artificiales!",
    footerText: "Creado con arquitectura web y alegría de celebración",
    modalTitle: "Crear Tarjeta de Cumpleaños Personalizada",
    modalIntro: "¡Ingresa los datos del cumpleañero para generar un enlace único y enviárselo al instante!",
    modalLabelRecipient: "Nombre del Festejado:",
    modalLabelAge: "Edad (Opcional):",
    modalLabelSender: "De parte de (Tú):",
    modalLabelPresets: "Plantillas de Deseos:",
    modalPresetWarm: "Afectuoso",
    modalPresetFunny: "Gracioso",
    modalPresetInspire: "Inspirador",
    modalPresetRomantic: "Romántico",
    modalLabelMsg: "Mensaje Personalizado:",
    modalLabelShareLink: "Enlace para Compartir:",
    modalBtnCopy: "Copiar",
    modalBtnPreview: "Vista Previa",
    modalBtnCopyShare: "Copiar y Compartir",
    toastLinkCopied: "¡Enlace copiado al portapapeles!",
    toastWishSent: "¡Tu mensaje ha sido fijado en el muro!",
    toastCandlesBlown: "¡Genial! ¡Todas las velas han sido apagadas!",
    toastPhotoSaved: "¡Foto de recuerdo PNG guardada con éxito!",
    recipientSpecial: "Día especial para {name}",
    ageSuffix: "Años",
    toastCardApplied: "¡Tarjeta de cumpleaños aplicada con éxito!",
    toastCandlesRelit: "¡Velas encendidas de nuevo!",
    toastMicReady: "¡Micrófono listo! ¡Sopla en el micrófono del dispositivo!",
    toastMicDenied: "Acceso al micrófono denegado. ¡Toca las velas para apagarlas!",
    toastSoundOn: "¡Efectos de sonido activados!",
    toastSoundOff: "¡Efectos de sonido silenciados!",
    guestTileSubtitle: "Deseo de Cumpleaños"
  }
};

// ============================================================================
// 2. Global State & Utilities
// ============================================================================
const state = {
  currentLang: 'vi',
  recipientName: '',
  senderName: '',
  age: null,
  customMessage: '',
  candlesCount: 5,
  candlesBlown: 0,
  isMusicPlaying: false,
  currentTrack: 'classic',
  soundFxEnabled: true,
  giftOpened: false,
  isListeningMic: false,
  motionPaused: false,
  includeCake: true,
  cakeConfig: {
    mode: 'basic',
    specialTheme: 'christmas',
    tier: 'classic-round',
    base: 'vanilla-cream',
    decor: 'gold-pearls',
    tierVariant: 'v1',
    baseVariant: 'v1',
    decorVariant: 'v1'
  },
  lastVoiceUtterance: null,
  lastSfxPlayed: null,
  sfxHistory: [],
  lastCardId: null
};

const LOCALE_MAP = {
  vi: 'vi-VN',
  en: 'en-US',
  th: 'th-TH',
  zh: 'zh-CN',
  ja: 'ja-JP',
  es: 'es-ES'
};

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(14px)';
    setTimeout(() => toast.remove(), 350);
  }, 3000);
}

function updatePolaroidDate() {
  const dateEl = document.getElementById('polaroid-date-display');
  if (!dateEl) return;
  const loc = LOCALE_MAP[state.currentLang] || 'en-US';
  dateEl.textContent = new Date().toLocaleDateString(loc, { year: 'numeric', month: 'short', day: 'numeric' });
}

// ============================================================================
// 3. Reactive Language Switching Engine
// ============================================================================
function updateMotionUi() {
  const t = translations[state.currentLang] || translations.vi;
  const lbl = document.getElementById('motion-toggle-label');
  if (lbl) lbl.textContent = state.motionPaused ? t.navMotionResume : t.navMotionPause;
}

function setMotionPaused(paused, persist = true) {
  state.motionPaused = Boolean(paused);
  if (state.motionPaused) document.documentElement.setAttribute('data-motion', 'paused');
  else document.documentElement.removeAttribute('data-motion');

  if (persist) {
    try { localStorage.setItem(MOTION_KEY, state.motionPaused ? 'paused' : 'active'); } catch {}
  }
  updateMotionUi();

  if (state.motionPaused) {
    stopConfettiLoop();
    stopFireworksLoop();
  } else {
    startConfettiLoop();
    if (fireworksParticles.length > 0) startFireworksLoop();
  }
}

function updateLanguage(lang) {
  if (!translations[lang]) lang = 'vi';
  state.currentLang = lang;
  const t = translations[lang];

  document.documentElement.lang = lang;
  document.title = t.pageTitle;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.textContent = val;
  };

  setText('nav-museum-label', t.navMuseum);
  updateMotionUi();
  const sfxLabelEl = document.getElementById('sfx-label');
  if (sfxLabelEl) sfxLabelEl.textContent = state.soundFxEnabled ? t.navSfxOn : t.navSfxOff;

  const brandText = document.querySelector('.nav-brand .brand-text');
  if (brandText) brandText.textContent = t.navBrand;
  const musicLabel = document.querySelector('.nav-music-label');
  if (musicLabel) musicLabel.textContent = t.navMusic;
  const ctaText = document.querySelector('.nav-cta-text');
  if (ctaText) ctaText.textContent = t.navPersonalize;

  const recipientNameDisplay = document.getElementById('recipient-name-display');
  if (recipientNameDisplay) {
    recipientNameDisplay.textContent = state.recipientName
      ? t.recipientSpecial.replace('{name}', state.recipientName)
      : t.recipientDefault;
  }
  setText('main-hero-subtitle', t.heroSubtitle);

  const cakeAgeDisplay = document.getElementById('cake-age-display');
  if (cakeAgeDisplay) {
    cakeAgeDisplay.textContent = state.age ? `${state.age} ${t.ageSuffix}` : t.cakeAgeDefault;
  }

  setText('candle-instruction', t.candleInst);
  const blowAllText = document.querySelector('#blow-all-candles-btn .btn-text');
  if (blowAllText) blowAllText.textContent = t.btnBlowAll;
  const relightText = document.querySelector('#relight-candles-btn .btn-text');
  if (relightText) relightText.textContent = t.btnRelight;
  const micBlowText = document.querySelector('#mic-blow-btn .btn-text');
  if (micBlowText) micBlowText.textContent = state.isListeningMic ? t.btnMicListening : t.btnMicBlow;

  setText('reveal-title', t.revealTitle);
  setText('reveal-text', t.revealText);
  setText('hero-scroll-label', t.heroScroll);

  setText('gift-badge-title', t.giftBadge);
  setText('gift-section-title', t.giftTitle);
  setText('gift-section-desc', t.giftDesc);
  setText('gift-hint-text', t.giftTapHint);
  setText('polaroid-congrats-title', t.giftCongratsTitle);
  setText('polaroid-congrats-body', t.giftCongratsBody);
  const polaroidFromDisplay = document.getElementById('polaroid-from-display');
  if (polaroidFromDisplay) {
    polaroidFromDisplay.textContent = state.senderName
      ? `${t.wishFromLabel} ${state.senderName}`
      : t.giftSignature;
  }
  setText('rewrap-gift-label', t.giftRewrap);

  setText('wish-card-title', t.wishTitle);
  setText('wish-body-text-1', state.customMessage || t.wishText1);
  setText('wish-body-text-2', t.wishText2);
  setText('sign-from-label', t.wishFromLabel);
  setText('sign-name-display', state.senderName || t.wishFromDefault);

  setText('memory-badge-label', t.memoryBadge);
  setText('memory-section-title', t.memoryTitle);
  ['mem1', 'mem2', 'mem3', 'mem4', 'mem5', 'mem6'].forEach(k => {
    setText(`${k}-title`, t[`${k}Title`]);
    setText(`${k}-text`, t[`${k}Text`]);
  });

  setText('booth-title', t.boothTitle);
  setText('booth-desc', t.boothDesc);
  setText('choose-photo-btn-text', t.boothChoosePhoto);
  setText('frame-style-label', t.boothFrameStyle);
  setText('sticker-palette-label', t.boothStickerLabel);
  setText('clear-stickers-text', t.boothClearStickers);
  setText('save-photo-text', t.boothSavePhoto);

  setText('guestbook-badge-label', t.guestbookBadge);
  setText('guestbook-title', t.guestbookTitle);
  setText('guestbook-desc', t.guestbookDesc);
  setText('form-name-label', t.guestFormName);
  setText('form-emoji-label', t.guestFormEmoji);
  setText('form-msg-label', t.guestFormMsg);
  setText('theme-color-label', t.guestThemeColor);
  setText('submit-wish-text', t.guestSubmitBtn);

  setText('music-badge-label', t.musicBadge);
  setText('music-title', t.musicTitle);
  setText('track-select-label', t.musicSelectLabel);
  const trackSelect = document.getElementById('track-select');
  if (trackSelect && trackSelect.options.length >= 5) {
    trackSelect.options[0].textContent = t.musicTrack1 || trackSelect.options[0].textContent;
    trackSelect.options[1].textContent = t.musicTrack2 || trackSelect.options[1].textContent;
    trackSelect.options[2].textContent = t.musicTrack3 || trackSelect.options[2].textContent;
    trackSelect.options[3].textContent = t.musicTrack4 || '04 · Starlight Dream Lofi Synth (D Major)';
    trackSelect.options[4].textContent = t.musicTrack5 || '05 · Neon Carnival Festival Pop (A Major)';
  }
  setText('music-btn-text', state.isMusicPlaying ? t.btnMusicStop : t.btnMusicPlay);

  setText('sfx-board-heading', t.sfxHeading);
  setText('sfx-label-horn', t.sfxHorn);
  setText('sfx-label-pop', t.sfxPop);
  setText('sfx-label-cheers', t.sfxCheers);
  setText('sfx-label-chimes', t.sfxChimes);

  setText('footer-fireworks-btn-label', t.footerFireworks);
  setText('footer-text', t.footerText);

  setText('modal-title', t.modalTitle);
  setText('modal-intro', t.modalIntro);
  setText('label-recipient-name', t.modalLabelRecipient);
  setText('label-custom-age', t.modalLabelAge);
  setText('label-sender-name', t.modalLabelSender);
  setText('label-presets', t.modalLabelPresets);
  setText('preset-btn-warm', t.modalPresetWarm);
  setText('preset-btn-funny', t.modalPresetFunny);
  setText('preset-btn-inspire', t.modalPresetInspire);
  setText('preset-btn-romantic', t.modalPresetRomantic);
  setText('label-custom-message', t.modalLabelMsg);
  setText('label-share-link', t.modalLabelShareLink);
  setText('copy-btn-text', t.modalBtnCopy);
  setText('preview-btn-text', t.modalBtnPreview);
  setText('copy-share-btn-text', t.modalBtnCopyShare);

  updatePolaroidDate();
  if (!userHasCustomPhoto) {
    generateDefaultBoothArtwork();
  }
  renderGuestbook();
}

// ============================================================================
// 4. Personalizer, Dual Cake Designer, API Card Share & Multilingual Voice
// ============================================================================
const CAKE_CATALOG = {
  basic: {
    tiers: [
      { id: 'classic-round', label: '2 Tầng Cổ Điển', layers: 2 },
      { id: 'royal-double', label: 'Hoàng Gia Đế Rộng', layers: 2 },
      { id: 'triple-tower', label: 'Tháp 3 Tầng', layers: 3 },
      { id: 'velvet-heart', label: 'Tầng Trái Tim', layers: 2 },
      { id: 'minimal-pillar', label: 'Trụ Cao Tối Giản', layers: 2 }
    ],
    bases: [
      { id: 'vanilla-cream', label: 'Kem Vani Sữa', colors: ['#f8e9ef', '#efc5d4', '#df5d86', '#a8325a'] },
      { id: 'dark-choco', label: 'Socola Đen Bỉ', colors: ['#7b4b3a', '#4a281d', '#331811', '#1e0d08'] },
      { id: 'matcha-zen', label: 'Matcha Trà Xanh', colors: ['#dcf2c4', '#9ccc65', '#558b2f', '#33691e'] },
      { id: 'berry-velvet', label: 'Dâu Đỏ Velvet', colors: ['#ffccd5', '#e63963', '#a61c3c', '#690d24'] },
      { id: 'midnight-glaze', label: 'Gương Đêm Sao', colors: ['#cfd8dc', '#455a64', '#1c2833', '#0d131a'] }
    ],
    decors: [
      { id: 'gold-pearls', label: 'Ngọc Trai Vàng', symbol: '◉', accent: '#d4a85e' },
      { id: 'macaron-crown', label: 'Vương Miện Macaron', symbol: '♛', accent: '#f4a2b8' },
      { id: 'floral-ribbon', label: 'Hoa & Dải Lụa', symbol: '✿', accent: '#81c784' },
      { id: 'starlight-sprinkles', label: 'Cốm Ánh Sao', symbol: '★', accent: '#ffd166' },
      { id: 'artisan-berries', label: 'Trái Cây Mọng', symbol: '◈', accent: '#ef4444' }
    ],
    variants: [
      { id: 'v1', label: 'S1 · Nguyên bản', tint: 0 },
      { id: 'v2', label: 'S2 · Pastel nhẹ', tint: 1 },
      { id: 'v3', label: 'S3 · Ánh kim', tint: 2 },
      { id: 'v4', label: 'S4 · Đậm đà', tint: 3 },
      { id: 'v5', label: 'S5 · Hoàng gia', tint: 4 }
    ]
  },
  special: {
    christmas: {
      title: 'Giáng Sinh (Christmas Special)',
      tiers: [
        { id: 'xmas-pine-tier', label: 'Thông Noel 3 Tầng', layers: 3 },
        { id: 'xmas-log-tier', label: 'Khúc Cây Bûche', layers: 2 },
        { id: 'xmas-igloo-tier', label: 'Lều Tuyết Bắc Cực', layers: 2 },
        { id: 'xmas-sleigh-tier', label: 'Xe Tuần Lộc', layers: 3 },
        { id: 'xmas-northpole-tier', label: 'Tháp Bắc Cực', layers: 3 }
      ],
      bases: [
        { id: 'xmas-snow-velvet', label: 'Nhung Tuyết Trắng', colors: ['#ffffff', '#e0f2fe', '#94a3b8', '#475569'] },
        { id: 'xmas-crimson-glaze', label: 'Đỏ Nhung Santa', colors: ['#fee2e2', '#dc2626', '#991b1b', '#5c0a0a'] },
        { id: 'xmas-emerald-frost', label: 'Xanh Thông Rừng', colors: ['#d1fae5', '#10b981', '#047857', '#064e3b'] },
        { id: 'xmas-gingerbread', label: 'Bánh Gừng Mật', colors: ['#fde68a', '#d97706', '#92400e', '#582506'] },
        { id: 'xmas-frost-gold', label: 'Vàng Băng Giá', colors: ['#fef9c3', '#eab308', '#a16207', '#713f12'] }
      ],
      decors: [
        { id: 'xmas-holly-berries', label: 'Nhánh Tầm Gửi', symbol: '❖', accent: '#22c55e' },
        { id: 'xmas-snowflakes', label: 'Bông Tuyết Băng', symbol: '❄', accent: '#bae6fd' },
        { id: 'xmas-candy-canes', label: 'Kẹo Gậy Bạc Hà', symbol: '✦', accent: '#ef4444' },
        { id: 'xmas-star-topper', label: 'Ngôi Sao Đỉnh', symbol: '★', accent: '#facc15' },
        { id: 'xmas-bells-ribbon', label: 'Chuông Vàng Lễ Hội', symbol: '◉', accent: '#fbbf24' }
      ]
    },
    tet: {
      title: 'Tết Nguyên Đán (Lunar New Year Special)',
      tiers: [
        { id: 'tet-pagoda-tier', label: 'Tháp Chùa 3 Tầng', layers: 3 },
        { id: 'tet-lantern-tier', label: 'Đèn Lồng Hội An', layers: 2 },
        { id: 'tet-chung-square', label: 'Bánh Chưng Vuông', layers: 2 },
        { id: 'tet-lotus-tier', label: 'Đài Sen Hoàng Kim', layers: 2 },
        { id: 'tet-imperial-tier', label: 'Cung Đình 3 Tầng', layers: 3 }
      ],
      bases: [
        { id: 'tet-vermilion-silk', label: 'Lụa Đỏ Son May Mắn', colors: ['#fecaca', '#ef4444', '#b91c1c', '#7f1d1d'] },
        { id: 'tet-apricot-gold', label: 'Hoàng Mai Phú Quý', colors: ['#fef08a', '#eab308', '#ca8a04', '#854d0e'] },
        { id: 'tet-peach-blossom', label: 'Hồng Phấn Hoa Đào', colors: ['#fce7f3', '#f472b6', '#db2777', '#831843'] },
        { id: 'tet-jade-porcelain', label: 'Ngọc Bích Thanh Tịnh', colors: ['#ccfbf1', '#2dd4bf', '#0f766e', '#115e59'] },
        { id: 'tet-lacquer-red', label: 'Sơn Mài Khảm Vàng', colors: ['#fde68a', '#991b1b', '#6b0f0f', '#3b0707'] }
      ],
      decors: [
        { id: 'tet-mai-blossom', label: 'Cành Hoa Mai Vàng', symbol: '✿', accent: '#facc15' },
        { id: 'tet-dao-blossom', label: 'Cành Hoa Đào Thắm', symbol: '❀', accent: '#f472b6' },
        { id: 'tet-lucky-coins', label: 'Kim Tiền Tài Lộc', symbol: '◉', accent: '#fbbf24' },
        { id: 'tet-red-envelopes', label: 'Bao Lì Xì Đỏ', symbol: '❖', accent: '#ef4444' },
        { id: 'tet-calligraphy-seal', label: 'Triện Chữ Phúc', symbol: '福', accent: '#fde047' }
      ]
    }
  }
};

function getNormalizedCakePayload() {
  const c = state.cakeConfig || {};
  if (c.mode === 'special') {
    const theme = c.specialTheme === 'tet' ? 'tet' : 'christmas';
    const spec = CAKE_CATALOG.special[theme];
    const validTier = spec.tiers.some(x => x.id === c.tier) ? c.tier : spec.tiers[0].id;
    const validBase = spec.bases.some(x => x.id === c.base) ? c.base : spec.bases[0].id;
    const validDecor = spec.decors.some(x => x.id === c.decor) ? c.decor : spec.decors[0].id;
    return {
      mode: 'special',
      specialTheme: theme,
      tier: validTier,
      base: validBase,
      decor: validDecor,
      palette: `${theme}-${validBase}`
    };
  }
  const basic = CAKE_CATALOG.basic;
  const validTier = basic.tiers.some(x => x.id === c.tier) ? c.tier : basic.tiers[0].id;
  const validBase = basic.bases.some(x => x.id === c.base) ? c.base : basic.bases[0].id;
  const validDecor = basic.decors.some(x => x.id === c.decor) ? c.decor : basic.decors[0].id;
  return {
    mode: 'basic',
    tier: validTier,
    base: validBase,
    decor: validDecor,
    palette: `basic-${validBase}`,
    variants: {
      tier: c.tierVariant || 'v1',
      base: c.baseVariant || 'v1',
      decor: c.decorVariant || 'v1'
    }
  };
}

function describeCakeSummary(cfg) {
  if (!cfg) return '';
  if (cfg.mode === 'special') {
    const theme = cfg.specialTheme === 'tet' ? 'tet' : 'christmas';
    const spec = CAKE_CATALOG.special[theme];
    const tLbl = spec.tiers.find(x => x.id === cfg.tier)?.label || cfg.tier;
    const bLbl = spec.bases.find(x => x.id === cfg.base)?.label || cfg.base;
    const dLbl = spec.decors.find(x => x.id === cfg.decor)?.label || cfg.decor;
    const tag = theme === 'tet' ? 'Special Tết' : 'Special Giáng Sinh';
    return `${tag} · ${tLbl} · ${bLbl} · ${dLbl}`;
  }
  const b = CAKE_CATALOG.basic;
  const tLbl = b.tiers.find(x => x.id === cfg.tier)?.label || cfg.tier;
  const bLbl = b.bases.find(x => x.id === cfg.base)?.label || cfg.base;
  const dLbl = b.decors.find(x => x.id === cfg.decor)?.label || cfg.decor;
  const tv = cfg.variants?.tier || state.cakeConfig.tierVariant || 'v1';
  const bv = cfg.variants?.base || state.cakeConfig.baseVariant || 'v1';
  const dv = cfg.variants?.decor || state.cakeConfig.decorVariant || 'v1';
  return `Cơ bản (${tv}/${bv}/${dv}) · ${tLbl} · ${bLbl} · ${dLbl}`;
}

function renderCakeVisuals() {
  const cakeEl = document.getElementById('celebration-cake');
  const summaryEl = document.getElementById('cake-active-summary');
  const modalSummary = document.getElementById('modal-cake-summary');
  const crestEl = document.getElementById('cake-special-crest');
  const decorsWrap = cakeEl?.querySelector('.cake-decorations');
  if (!cakeEl) return;

  const norm = getNormalizedCakePayload();
  let tierMeta;
  let baseMeta;
  let decorMeta;

  if (norm.mode === 'special') {
    const spec = CAKE_CATALOG.special[norm.specialTheme];
    tierMeta = spec.tiers.find(x => x.id === norm.tier) || spec.tiers[0];
    baseMeta = spec.bases.find(x => x.id === norm.base) || spec.bases[0];
    decorMeta = spec.decors.find(x => x.id === norm.decor) || spec.decors[0];
    if (crestEl) {
      crestEl.hidden = false;
      crestEl.textContent = norm.specialTheme === 'tet' ? 'SPECIAL · TẾT NGUYÊN ĐÁN' : 'SPECIAL · GIÁNG SINH';
    }
  } else {
    const b = CAKE_CATALOG.basic;
    tierMeta = b.tiers.find(x => x.id === norm.tier) || b.tiers[0];
    baseMeta = b.bases.find(x => x.id === norm.base) || b.bases[0];
    decorMeta = b.decors.find(x => x.id === norm.decor) || b.decors[0];
    if (crestEl) crestEl.hidden = true;
  }

  cakeEl.setAttribute('data-cake-mode', norm.mode);
  cakeEl.setAttribute('data-special-theme', norm.specialTheme || 'none');
  cakeEl.setAttribute('data-tier', norm.tier);
  cakeEl.setAttribute('data-base', norm.base);
  cakeEl.setAttribute('data-decor', norm.decor);
  cakeEl.setAttribute('data-tiers', String(tierMeta.layers || 2));

  cakeEl.style.setProperty('--cake-top-start', baseMeta.colors[0]);
  cakeEl.style.setProperty('--cake-top-end', baseMeta.colors[1]);
  cakeEl.style.setProperty('--cake-bot-start', baseMeta.colors[1]);
  cakeEl.style.setProperty('--cake-bot-mid', baseMeta.colors[2]);
  cakeEl.style.setProperty('--cake-bot-end', baseMeta.colors[3]);
  cakeEl.style.setProperty('--cake-accent', decorMeta.accent || '#d4a85e');

  if (decorsWrap) {
    decorsWrap.replaceChildren();
    for (let i = 0; i < 5; i++) {
      const em = document.createElement('span');
      em.className = 'cake-decor-emblem';
      em.textContent = decorMeta.symbol;
      em.style.color = decorMeta.accent;
      decorsWrap.appendChild(em);
    }
  }

  const label = describeCakeSummary(norm);
  if (summaryEl) summaryEl.textContent = label;
  if (modalSummary) {
    modalSummary.textContent = state.includeCake ? `Đang đính kèm: ${label}` : 'Chưa đính kèm bánh kem (chỉ gửi thiệp).';
  }
}

function setupCakeDesigner() {
  const basicFrame = document.getElementById('cake-frame-basic');
  const specialFrame = document.getElementById('cake-frame-special');
  if (!basicFrame || !specialFrame) {
    renderCakeVisuals();
    return;
  }

  const renderBasicFrame = () => {
    const b = CAKE_CATALOG.basic;
    const renderPart = (containerId, variantContainerId, items, stateKey, varKey) => {
      const container = document.getElementById(containerId);
      const vContainer = document.getElementById(variantContainerId);
      if (container) {
        container.replaceChildren();
        items.forEach((item) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'cake-opt-btn' + (state.cakeConfig.mode === 'basic' && state.cakeConfig[stateKey] === item.id ? ' active' : '');
          btn.dataset.value = item.id;
          btn.textContent = item.label;
          btn.addEventListener('click', () => {
            state.cakeConfig.mode = 'basic';
            state.cakeConfig[stateKey] = item.id;
            syncDesignerUi();
            playSfx('pop');
          });
          container.appendChild(btn);
        });
      }
      if (vContainer) {
        vContainer.replaceChildren();
        b.variants.forEach((v) => {
          const vBtn = document.createElement('button');
          vBtn.type = 'button';
          vBtn.className = 'cake-var-btn' + (state.cakeConfig.mode === 'basic' && state.cakeConfig[varKey] === v.id ? ' active' : '');
          vBtn.dataset.variant = v.id;
          vBtn.textContent = v.label;
          vBtn.addEventListener('click', () => {
            state.cakeConfig.mode = 'basic';
            state.cakeConfig[varKey] = v.id;
            syncDesignerUi();
            playSfx('pop');
          });
          vContainer.appendChild(vBtn);
        });
      }
    };

    renderPart('basic-tier-options', 'basic-tier-variants', b.tiers, 'tier', 'tierVariant');
    renderPart('basic-base-options', 'basic-base-variants', b.bases, 'base', 'baseVariant');
    renderPart('basic-decor-options', 'basic-decor-variants', b.decors, 'decor', 'decorVariant');
  };

  const renderSpecialFrame = () => {
    const theme = state.cakeConfig.specialTheme === 'tet' ? 'tet' : 'christmas';
    const spec = CAKE_CATALOG.special[theme];

    document.querySelectorAll('.special-tab-btn').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.specialTheme === theme);
    });

    const renderSpecPart = (containerId, items, stateKey) => {
      const container = document.getElementById(containerId);
      if (!container) return;
      container.replaceChildren();
      items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cake-opt-btn' + (state.cakeConfig.mode === 'special' && state.cakeConfig[stateKey] === item.id ? ' active' : '');
        btn.dataset.value = item.id;
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          state.cakeConfig.mode = 'special';
          state.cakeConfig.specialTheme = theme;
          state.cakeConfig[stateKey] = item.id;
          if (!spec.tiers.some(x => x.id === state.cakeConfig.tier)) state.cakeConfig.tier = spec.tiers[0].id;
          if (!spec.bases.some(x => x.id === state.cakeConfig.base)) state.cakeConfig.base = spec.bases[0].id;
          if (!spec.decors.some(x => x.id === state.cakeConfig.decor)) state.cakeConfig.decor = spec.decors[0].id;
          syncDesignerUi();
          playSfx('chimes');
        });
        container.appendChild(btn);
      });
    };

    renderSpecPart('special-tier-options', spec.tiers, 'tier');
    renderSpecPart('special-base-options', spec.bases, 'base');
    renderSpecPart('special-decor-options', spec.decors, 'decor');
  };

  function syncDesignerUi() {
    basicFrame.classList.toggle('active-frame', state.cakeConfig.mode === 'basic');
    specialFrame.classList.toggle('active-frame', state.cakeConfig.mode === 'special');
    renderBasicFrame();
    renderSpecialFrame();
    renderCakeVisuals();
  }

  document.querySelectorAll('.special-tab-btn').forEach((tab) => {
    tab.addEventListener('click', () => {
      const theme = tab.dataset.specialTheme === 'tet' ? 'tet' : 'christmas';
      const spec = CAKE_CATALOG.special[theme];
      state.cakeConfig.mode = 'special';
      state.cakeConfig.specialTheme = theme;
      state.cakeConfig.tier = spec.tiers[0].id;
      state.cakeConfig.base = spec.bases[0].id;
      state.cakeConfig.decor = spec.decors[0].id;
      syncDesignerUi();
      playSfx('pop');
    });
  });

  state._syncDesignerUi = syncDesignerUi;
  syncDesignerUi();
}

let cachedVoices = [];
function refreshVoiceCache() {
  try {
    if ('speechSynthesis' in window) {
      cachedVoices = window.speechSynthesis.getVoices() || [];
    }
  } catch {
    cachedVoices = [];
  }
}
refreshVoiceCache();
try {
  if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoiceCache);
  }
} catch {}

function buildGiftSpeechText(bcp47Lang) {
  const short = String(bcp47Lang || 'en').slice(0, 2).toLowerCase();
  const who = state.recipientName || (short === 'vi' ? 'bạn thân yêu' : 'dear friend');
  const fromPart = state.senderName ? ` — ${state.senderName}` : '';
  const templates = {
    vi: `Chúc mừng sinh nhật ${who}! Chúc bạn tuổi mới thật nhiều niềm vui, sức khỏe và thành công rực rỡ!${fromPart}`,
    en: `Happy Birthday ${who}! Wishing you endless joy, radiant health, and a magical year ahead!${fromPart}`,
    th: `สุขสันต์วันเกิด ${who}! ขอให้มีความสุขมากๆ และสมหวังในทุกสิ่งที่ปรารถนา!${fromPart}`,
    zh: `祝 ${who} 生日快乐！愿你新的一岁平安喜乐，万事胜意！${fromPart}`,
    ja: `${who}さん、お誕生日おめでとうございます！笑顔あふれる素敵な一年になりますように！${fromPart}`,
    es: `¡Feliz cumpleaños ${who}! ¡Te deseo alegría infinita y muchos éxitos en este nuevo año!${fromPart}`,
    fr: `Joyeux anniversaire ${who} ! Je te souhaite une année remplie de bonheur et de réussite !${fromPart}`,
    ko: `${who}님, 생일 축하합니다! 행복하고 빛나는 한 해가 되길 바랍니다!${fromPart}`,
    de: `Alles Gute zum Geburtstag ${who}! Ich wünsche dir viel Glück, Gesundheit und Freude!${fromPart}`
  };
  return templates[short] || templates.en;
}

function speakGiftGreeting(langOverride) {
  const select = document.getElementById('gift-voice-lang');
  const captionEl = document.getElementById('gift-voice-caption');
  const chosen = langOverride || (select?.value && select.value !== 'auto' ? select.value : (LOCALE_MAP[state.currentLang] || navigator.language || 'en-US'));
  const text = buildGiftSpeechText(chosen);

  if (captionEl) captionEl.textContent = `"${text}"`;
  let usedSpeechApi = false;

  if (state.soundFxEnabled && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function') {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = chosen;
      utter.rate = 1.0;
      utter.pitch = 1.04;
      const prefix = String(chosen).slice(0, 2).toLowerCase();
      const matchVoice = cachedVoices.find(v => v.lang && v.lang.toLowerCase() === chosen.toLowerCase()) ||
        cachedVoices.find(v => v.lang && v.lang.toLowerCase().startsWith(prefix));
      if (matchVoice) utter.voice = matchVoice;
      window.speechSynthesis.speak(utter);
      usedSpeechApi = true;
    } catch {
      usedSpeechApi = false;
    }
  }

  state.lastVoiceUtterance = { lang: chosen, text, usedSpeechApi, timestamp: Date.now() };
  return state.lastVoiceUtterance;
}

function getCardsApiEndpoint() {
  const host = window.location.hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === 'museum-frontend-1305.netlify.app') {
    return `${window.location.origin}/api/cards`;
  }
  return 'https://museum-frontend-1305.netlify.app/api/cards';
}

function encodeCakeFallbackParam(cakeObj) {
  try {
    const json = JSON.stringify(cakeObj);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  } catch {
    return '';
  }
}

function decodeCakeFallbackParam(b64) {
  try {
    const pad = b64.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(pad);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function applyCakeConfigObject(rawCake) {
  if (!rawCake || typeof rawCake !== 'object') return;
  state.cakeConfig.mode = rawCake.mode === 'special' ? 'special' : 'basic';
  if (state.cakeConfig.mode === 'special') {
    state.cakeConfig.specialTheme = rawCake.specialTheme === 'tet' ? 'tet' : 'christmas';
  }
  if (typeof rawCake.tier === 'string') state.cakeConfig.tier = rawCake.tier;
  if (typeof rawCake.base === 'string') state.cakeConfig.base = rawCake.base;
  if (typeof rawCake.decor === 'string') state.cakeConfig.decor = rawCake.decor;
  if (rawCake.variants && typeof rawCake.variants === 'object') {
    if (typeof rawCake.variants.tier === 'string') state.cakeConfig.tierVariant = rawCake.variants.tier;
    if (typeof rawCake.variants.base === 'string') state.cakeConfig.baseVariant = rawCake.variants.base;
    if (typeof rawCake.variants.decor === 'string') state.cakeConfig.decorVariant = rawCake.variants.decor;
  }
  state.includeCake = true;
  if (typeof state._syncDesignerUi === 'function') state._syncDesignerUi();
  else renderCakeVisuals();
}

function showReceiverArrivalExperience(hasAttachedCake) {
  const overlay = document.getElementById('receiver-arrival-overlay');
  const fromEl = document.getElementById('receiver-overlay-from');
  const cakeEl = document.getElementById('receiver-overlay-cake');
  const openBtn = document.getElementById('open-received-card-btn');
  if (!overlay) return;

  if (fromEl) {
    fromEl.textContent = state.senderName
      ? `Gửi từ ${state.senderName} dành riêng cho ${state.recipientName || 'bạn'}`
      : `Một tấm thiệp đặc biệt dành tặng ${state.recipientName || 'bạn'}`;
  }
  if (cakeEl) {
    if (hasAttachedCake) {
      cakeEl.hidden = false;
      cakeEl.textContent = `Kèm bánh kem: ${describeCakeSummary(getNormalizedCakePayload())}`;
    } else {
      cakeEl.hidden = true;
    }
  }
  overlay.hidden = false;

  if (openBtn && !openBtn.dataset.bound) {
    openBtn.dataset.bound = '1';
    openBtn.addEventListener('click', () => {
      overlay.hidden = true;
      playSfx('card_open');
      if (!state.motionPaused) {
        burstConfetti(140);
        launchFireworks(5);
      }
      speakGiftGreeting();
      document.getElementById('hero')?.scrollIntoView({ behavior: state.motionPaused ? 'auto' : 'smooth' });
    });
  }
}

async function loadUrlPersonalization() {
  try {
    const params = new URLSearchParams(window.location.search);
    const cardId = params.get('card');
    let hydratedFromCard = false;
    let cardHasAttachedCake = false;

    if (cardId && /^[a-zA-Z0-9_-]{8,32}$/.test(cardId)) {
      try {
        const res = await fetch(`${getCardsApiEndpoint()}?id=${encodeURIComponent(cardId)}`, {
          headers: { Accept: 'application/json' }
        });
        if (res.ok) {
          const data = await res.json();
          const card = data?.card || data;
          if (card && card.to) {
            hydratedFromCard = true;
            state.lastCardId = cardId;
            state.recipientName = String(card.to).slice(0, 40);
            state.senderName = card.from ? String(card.from).slice(0, 40) : '';
            state.age = Number.isInteger(card.age) ? card.age : null;
            state.customMessage = card.message ? String(card.message).slice(0, 500) : '';
            if (card.lang && translations[card.lang]) state.currentLang = card.lang;
            if (card.trackId && MELODIES[card.trackId]) {
              state.currentTrack = card.trackId;
              const ts = document.getElementById('track-select');
              if (ts) ts.value = card.trackId;
            }
            if (card.includeCake && card.cakeConfig) {
              cardHasAttachedCake = true;
              applyCakeConfigObject(card.cakeConfig);
            } else {
              state.includeCake = false;
            }
          }
        }
      } catch {}
    }

    if (!hydratedFromCard) {
      const name = params.get('name');
      const from = params.get('from');
      const age = params.get('age');
      const msg = params.get('msg');
      const lang = params.get('lang');
      const track = params.get('track');
      const cakeParam = params.get('cake');

      if (lang && translations[lang]) state.currentLang = lang;
      if (track && MELODIES[track]) state.currentTrack = track;
      if (name) state.recipientName = name.trim().slice(0, 40);
      if (from) state.senderName = from.trim().slice(0, 40);
      if (age) {
        const parsedAge = parseInt(age, 10);
        if (!isNaN(parsedAge) && parsedAge > 0 && parsedAge <= 120) state.age = parsedAge;
      }
      if (msg) state.customMessage = msg.trim().slice(0, 500);
      if (cakeParam) {
        const decoded = decodeCakeFallbackParam(cakeParam);
        if (decoded) {
          cardHasAttachedCake = true;
          applyCakeConfigObject(decoded);
        }
      }
      if (name || msg || cakeParam) hydratedFromCard = true;
    }

    const langSelect = document.getElementById('lang-select');
    if (langSelect && translations[state.currentLang]) langSelect.value = state.currentLang;
    const trackSelect = document.getElementById('track-select');
    if (trackSelect && MELODIES[state.currentTrack]) trackSelect.value = state.currentTrack;

    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined && v !== null) el.value = v; };
    setVal('custom-recipient-name', state.recipientName);
    setVal('custom-age', state.age);
    setVal('custom-sender-name', state.senderName);
    setVal('custom-wish-message', state.customMessage);

    updateGeneratedLink();
    updateLanguage(state.currentLang);
    renderCakeVisuals();

    if (hydratedFromCard) {
      showReceiverArrivalExperience(cardHasAttachedCake);
    }
  } catch (err) {
    console.warn('URL parsing notice:', err);
  }
}

function buildFallbackShareUrl() {
  const url = new URL(window.location.href);
  url.search = '';

  const recipient = document.getElementById('custom-recipient-name')?.value.trim() || state.recipientName;
  const age = document.getElementById('custom-age')?.value.trim();
  const sender = document.getElementById('custom-sender-name')?.value.trim() || state.senderName;
  const msg = document.getElementById('custom-wish-message')?.value.trim() || state.customMessage;

  if (recipient) url.searchParams.set('name', recipient);
  if (age) url.searchParams.set('age', age);
  if (sender) url.searchParams.set('from', sender);
  if (msg) url.searchParams.set('msg', msg);
  if (state.currentLang !== 'vi') url.searchParams.set('lang', state.currentLang);
  if (state.currentTrack && state.currentTrack !== 'classic') url.searchParams.set('track', state.currentTrack);
  if (state.includeCake) {
    const encodedCake = encodeCakeFallbackParam(getNormalizedCakePayload());
    if (encodedCake) url.searchParams.set('cake', encodedCake);
  }

  return url.toString();
}

function updateGeneratedLink() {
  const shareInput = document.getElementById('generated-share-link');
  if (!shareInput) return;
  if (state.lastCardId) {
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('card', state.lastCardId);
    shareInput.value = url.toString();
    return;
  }
  shareInput.value = buildFallbackShareUrl();
}

async function saveCardToBackendOrFallback() {
  const recipient = (document.getElementById('custom-recipient-name')?.value || state.recipientName || 'Friend').trim().slice(0, 40);
  const ageRaw = parseInt(document.getElementById('custom-age')?.value, 10);
  const sender = (document.getElementById('custom-sender-name')?.value || '').trim().slice(0, 40);
  const message = (document.getElementById('custom-wish-message')?.value || '').trim().slice(0, 500);
  const includeCakeEl = document.getElementById('include-cake-toggle');
  state.includeCake = includeCakeEl ? includeCakeEl.checked : state.includeCake;

  const payload = {
    to: recipient,
    from: sender,
    message,
    lang: state.currentLang,
    trackId: state.currentTrack || 'classic',
    includeCake: Boolean(state.includeCake),
    _hp_trap: ''
  };
  if (Number.isInteger(ageRaw) && ageRaw >= 1 && ageRaw <= 120) {
    payload.age = ageRaw;
  }
  if (state.includeCake) {
    payload.cakeConfig = getNormalizedCakePayload();
  }

  try {
    const res = await fetch(getCardsApiEndpoint(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.id) {
        state.lastCardId = data.id;
        const url = new URL(window.location.href);
        url.search = '';
        url.searchParams.set('card', data.id);
        const shareInput = document.getElementById('generated-share-link');
        if (shareInput) shareInput.value = url.toString();
        return url.toString();
      }
    }
  } catch {}

  const fallback = buildFallbackShareUrl();
  const shareInput = document.getElementById('generated-share-link');
  if (shareInput) shareInput.value = fallback;
  return fallback;
}

function applyPersonalization() {
  const recipient = document.getElementById('custom-recipient-name')?.value.trim() || '';
  const ageVal = parseInt(document.getElementById('custom-age')?.value, 10);
  const sender = document.getElementById('custom-sender-name')?.value.trim() || '';
  const msg = document.getElementById('custom-wish-message')?.value.trim() || '';
  const includeCakeEl = document.getElementById('include-cake-toggle');
  if (includeCakeEl) state.includeCake = includeCakeEl.checked;

  state.recipientName = recipient.slice(0, 40);
  state.age = (!isNaN(ageVal) && ageVal > 0 && ageVal <= 120) ? ageVal : null;
  state.senderName = sender.slice(0, 40);
  state.customMessage = msg.slice(0, 500);

  updateLanguage(state.currentLang);
  updateGeneratedLink();
  renderCakeVisuals();

  const modal = document.getElementById('personalizer-modal');
  if (modal && typeof modal.close === 'function' && modal.open) modal.close();

  if (!state.motionPaused) burstConfetti(100);
  showToast(translations[state.currentLang].toastCardApplied, 'success');
}

// ============================================================================
// 5. Interactive 3D Cake & Candle Blowing Experience
// ============================================================================
let candleTimeouts = [];

function clearCandleTimeouts() {
  candleTimeouts.forEach(t => clearTimeout(t));
  candleTimeouts = [];
}

function setupCakeAndCandles() {
  const candles = document.querySelectorAll('.candle');
  state.candlesCount = candles.length;
  state.candlesBlown = 0;

  candles.forEach((candle, idx) => {
    candle.addEventListener('click', () => blowCandle(candle, idx));
  });

  document.getElementById('blow-all-candles-btn')?.addEventListener('click', blowAllCandles);
  document.getElementById('relight-candles-btn')?.addEventListener('click', relightAllCandles);
  document.getElementById('mic-blow-btn')?.addEventListener('click', toggleMicDetection);
  document.getElementById('scroll-to-gift-btn')?.addEventListener('click', () => {
    document.getElementById('surprise-gift')?.scrollIntoView({ behavior: state.motionPaused ? 'auto' : 'smooth' });
  });
}

function blowCandle(candle) {
  const flame = candle.querySelector('.flame');
  if (flame && !flame.classList.contains('blown')) {
    flame.classList.add('blown');
    candle.classList.add('blown');
    state.candlesBlown++;
    playSfx('blow');
    if (state.candlesBlown >= state.candlesCount) onAllCandlesBlown();
  }
}

function blowAllCandles() {
  clearCandleTimeouts();
  const candles = document.querySelectorAll('.candle');
  let delay = 0;
  candles.forEach((candle) => {
    const t = setTimeout(() => blowCandle(candle), delay);
    candleTimeouts.push(t);
    delay += 110;
  });
}

function relightAllCandles() {
  clearCandleTimeouts();
  document.querySelectorAll('.candle').forEach(candle => {
    candle.querySelector('.flame')?.classList.remove('blown');
    candle.classList.remove('blown');
  });
  state.candlesBlown = 0;

  const popup = document.getElementById('wish-reveal-popup');
  if (popup) popup.style.display = 'none';

  playSfx('chimes');
  showToast(translations[state.currentLang].toastCandlesRelit, 'info');
}

function onAllCandlesBlown() {
  setTimeout(() => {
    const popup = document.getElementById('wish-reveal-popup');
    if (popup) popup.style.display = 'block';
    if (!state.motionPaused) {
      burstConfetti(140);
      launchFireworks(4);
    }
    playSfx('cheers');
    showToast(translations[state.currentLang].toastCandlesBlown, 'success');
  }, 350);
}

let micStream = null, micAudioCtx = null, micAnalyser = null, micAnimationId = 0;

async function toggleMicDetection() {
  const micBtnText = document.querySelector('#mic-blow-btn .btn-text');
  const t = translations[state.currentLang];

  if (state.isListeningMic) {
    state.isListeningMic = false;
    if (micStream) micStream.getTracks().forEach(tr => tr.stop());
    if (micAudioCtx) micAudioCtx.close().catch(() => {});
    cancelAnimationFrame(micAnimationId);
    if (micBtnText) micBtnText.textContent = t.btnMicBlow;
    return;
  }

  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    micAnalyser = micAudioCtx.createAnalyser();
    micAnalyser.fftSize = 256;
    const source = micAudioCtx.createMediaStreamSource(micStream);
    source.connect(micAnalyser);

    state.isListeningMic = true;
    if (micBtnText) micBtnText.textContent = t.btnMicListening;
    showToast(t.toastMicReady, 'info');

    const dataArray = new Uint8Array(micAnalyser.frequencyBinCount);
    function checkBlow() {
      if (!state.isListeningMic) return;
      micAnalyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      if (sum / dataArray.length > 68) {
        blowAllCandles();
        setTimeout(() => {
          if (state.isListeningMic) micAnimationId = requestAnimationFrame(checkBlow);
        }, 1200);
        return;
      }
      micAnimationId = requestAnimationFrame(checkBlow);
    }
    checkBlow();
  } catch {
    showToast(t.toastMicDenied, 'info');
    state.isListeningMic = false;
    if (micBtnText) micBtnText.textContent = t.btnMicBlow;
  }
}

// ============================================================================
// 6. Interactive 3D Surprise Gift Box
// ============================================================================
function setupGiftBox() {
  const giftBox = document.getElementById('gift-box');
  const revealedCard = document.getElementById('gift-revealed-card');
  const rewrapBtn = document.getElementById('rewrap-gift-btn');

  if (giftBox) {
    giftBox.addEventListener('click', () => {
      if (!state.giftOpened) {
        state.giftOpened = true;
        giftBox.classList.add('opened');
        updatePolaroidDate();
        playSfx('horn');
        if (!state.motionPaused) burstConfetti(90);
        speakGiftGreeting();

        setTimeout(() => {
          if (revealedCard) revealedCard.style.display = 'block';
        }, 450);
      }
    });

    giftBox.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        giftBox.click();
      }
    });
  }

  document.getElementById('replay-gift-voice-btn')?.addEventListener('click', () => {
    speakGiftGreeting();
  });

  rewrapBtn?.addEventListener('click', () => {
    state.giftOpened = false;
    giftBox?.classList.remove('opened');
    if (revealedCard) revealedCard.style.display = 'none';
    try { window.speechSynthesis?.cancel(); } catch {}
    playSfx('pop');
  });
}

// ============================================================================
// 7. Interactive Offline Photo Booth (Local Artwork + Draggable Vector Stamps)
// ============================================================================
let userHasCustomPhoto = false;
const STICKER_META = {
  star: { symbol: '★', label: 'Star', color: '#d4a85e' },
  crown: { symbol: '♛', label: 'Crown', color: '#f1cf88' },
  spark: { symbol: '✦', label: 'Spark', color: '#58b89c' },
  heart: { symbol: '♥', label: 'Heart', color: '#df5d86' },
  ribbon: { symbol: '❖', label: 'Crest', color: '#9d94e8' },
  seal: { symbol: '◉', label: 'Seal', color: '#f4eee8' }
};

function generateDefaultBoothArtwork() {
  const imgEl = document.getElementById('user-photo-preview');
  if (!imgEl) return;

  const cv = document.createElement('canvas');
  cv.width = 720;
  cv.height = 540;
  const ctx = cv.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 720, 540);
  g.addColorStop(0, '#14111a');
  g.addColorStop(0.55, '#251a2e');
  g.addColorStop(1, '#120f17');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 720, 540);

  // Architectural geometric framing lines
  ctx.strokeStyle = 'rgba(212, 168, 94, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 664, 484);

  ctx.strokeStyle = 'rgba(223, 93, 134, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(360, 240, 130, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(360, 240, 96, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(212, 168, 94, 0.4)';
  ctx.stroke();

  ctx.fillStyle = '#d4a85e';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BIRTHDAY MAGIC · KEEPSAKE STUDIO', 360, 92);

  ctx.fillStyle = '#f4eee8';
  ctx.font = 'italic 54px "Newsreader", Georgia, serif';
  ctx.fillText(state.recipientName || 'Happy Birthday', 360, 250);

  ctx.fillStyle = '#df5d86';
  ctx.font = '600 18px "Be Vietnam Pro", sans-serif';
  ctx.fillText(new Date().toLocaleDateString(LOCALE_MAP[state.currentLang] || 'en-US', { year: 'numeric', month: 'long', day: 'numeric' }), 360, 305);

  ctx.fillStyle = 'rgba(244, 238, 232, 0.65)';
  ctx.font = '500 14px "Be Vietnam Pro", sans-serif';
  ctx.fillText('OFFLINE STUDIO ARTWORK · UPLOAD YOUR OWN PHOTO ANYTIME', 360, 466);

  imgEl.src = cv.toDataURL('image/png');
}

function attachStickerDrag(sticker, frameInner) {
  let dragging = false;
  let pointerId = null;

  sticker.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.sticker-remove-x')) return;
    dragging = true;
    pointerId = e.pointerId;
    sticker.setPointerCapture?.(e.pointerId);
    e.stopPropagation();
  });

  sticker.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const rect = frameInner.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const pctX = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    const pctY = Math.max(10, Math.min(90, ((e.clientY - rect.top) / rect.height) * 100));
    sticker.style.left = `${pctX.toFixed(1)}%`;
    sticker.style.top = `${pctY.toFixed(1)}%`;
  });

  const end = (e) => {
    if (e.pointerId === pointerId) {
      dragging = false;
      pointerId = null;
    }
  };
  sticker.addEventListener('pointerup', end);
  sticker.addEventListener('pointercancel', end);
}

function setupPhotoBooth() {
  const photoInput = document.getElementById('photo-file-input');
  const photoPreview = document.getElementById('user-photo-preview');
  const photoFrame = document.getElementById('photo-frame');
  const frameInner = document.getElementById('frame-inner');
  const frameBtns = document.querySelectorAll('.frame-btn');
  const stickerBtns = document.querySelectorAll('.sticker-btn');
  const stickersLayer = document.getElementById('stickers-layer');
  const clearStickersBtn = document.getElementById('clear-stickers-btn');
  const savePhotoBtn = document.getElementById('save-photo-btn');

  generateDefaultBoothArtwork();

  if (photoInput && photoPreview) {
    photoInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (evt) => {
          userHasCustomPhoto = true;
          photoPreview.src = String(evt.target?.result || '');
          playSfx('pop');
        };
        reader.readAsDataURL(file);
      }
    });
  }

  frameBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      frameBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const styleClass = btn.getAttribute('data-frame');
      if (photoFrame && styleClass) photoFrame.className = `photo-frame ${styleClass}`;
      playSfx('pop');
    });
  });

  stickerBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-sticker') || 'star';
      const meta = STICKER_META[type] || STICKER_META.star;
      if (!stickersLayer || !frameInner) return;

      const sticker = document.createElement('div');
      sticker.className = 'placed-sticker';
      sticker.setAttribute('data-sticker-type', type);
      sticker.style.left = `${(Math.random() * 60 + 20).toFixed(1)}%`;
      sticker.style.top = `${(Math.random() * 56 + 22).toFixed(1)}%`;

      const txt = document.createElement('span');
      txt.textContent = `${meta.symbol} ${meta.label}`;
      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'sticker-remove-x';
      rm.setAttribute('aria-label', `Remove ${meta.label}`);
      rm.textContent = '×';
      rm.addEventListener('click', (e) => {
        e.stopPropagation();
        sticker.remove();
        playSfx('pop');
      });

      sticker.append(txt, rm);
      attachStickerDrag(sticker, frameInner);
      stickersLayer.appendChild(sticker);
      playSfx('pop');
    });
  });

  clearStickersBtn?.addEventListener('click', () => {
    stickersLayer?.replaceChildren();
    playSfx('pop');
  });

  savePhotoBtn?.addEventListener('click', exportPhotoKeepsake);
}

function exportPhotoKeepsake() {
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 760;
  const ctx = canvas.getContext('2d');

  const photoFrame = document.getElementById('photo-frame');
  const frameClass = photoFrame ? photoFrame.className : '';
  const isGold = frameClass.includes('gold-style');
  const isNeon = frameClass.includes('neon-style');
  const isVintage = frameClass.includes('vintage-style');

  if (isGold) {
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#d4a85e');
    grad.addColorStop(0.5, '#f1cf88');
    grad.addColorStop(1, '#a77b34');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(20, 20, canvas.width - 40, canvas.height - 40);
  } else if (isNeon) {
    ctx.fillStyle = '#100e18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#58b89c';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);
  } else if (isVintage) {
    ctx.fillStyle = '#f5efe4';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  } else {
    ctx.fillStyle = '#faf6f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#d7cfc2';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);
  }

  const imgX = 45, imgY = 45, imgW = 710, imgH = 550;
  const img = document.getElementById('user-photo-preview');
  if (img && img.complete && img.naturalWidth > 0) {
    try { ctx.drawImage(img, imgX, imgY, imgW, imgH); } catch {}
  }

  // Draw placed vector badges onto exported PNG
  document.querySelectorAll('.placed-sticker').forEach(stk => {
    const type = stk.getAttribute('data-sticker-type') || 'star';
    const meta = STICKER_META[type] || STICKER_META.star;
    const leftPct = parseFloat(stk.style.left) || 50;
    const topPct = parseFloat(stk.style.top) || 50;
    const sx = imgX + imgW * (leftPct / 100);
    const sy = imgY + imgH * (topPct / 100);

    ctx.save();
    ctx.fillStyle = 'rgba(17, 15, 20, 0.88)';
    ctx.strokeStyle = meta.color;
    ctx.lineWidth = 2;
    ctx.fillRect(sx - 56, sy - 18, 112, 36);
    ctx.strokeRect(sx - 56, sy - 18, 112, 36);
    ctx.fillStyle = meta.color;
    ctx.font = 'bold 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${meta.symbol} ${meta.label}`, sx, sy + 1);
    ctx.restore();
  });

  const name = state.recipientName || 'Best Friend';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = isNeon ? '#58b89c' : (isGold ? '#8c5e25' : (isVintage ? '#5c3a21' : '#19161d'));
  ctx.font = 'italic 34px "Newsreader", Georgia, serif';
  ctx.fillText(`Happy Birthday, ${name}`, canvas.width / 2, 665);

  ctx.fillStyle = isNeon ? '#d4a85e' : '#6b6258';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('BIRTHDAY MAGIC · OFFLINE KEEPSAKE STUDIO', canvas.width / 2, 708);

  try {
    const link = document.createElement('a');
    link.download = `Birthday-Keepsake-${name.replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast(translations[state.currentLang].toastPhotoSaved, 'success');
  } catch {
    showToast('Snapshot ready!', 'info');
  }
}

// ============================================================================
// 8. Birthday Wishes Wall / Guestbook (Safe DOM + Toggle Like + Delete Own)
// ============================================================================
const GUESTBOOK_STORAGE_KEY = 'birthday_guestbook_wishes_v3';

const defaultWishes = {
  vi: [
    { id: 1, author: 'Bảo Trâm', emoji: '✦', text: 'Chúc mừng sinh nhật bạn hiền! Tuổi mới luôn rạng ngời, may mắn ngập tràn và thành công rực rỡ nha!', theme: 'rose', likes: 12 },
    { id: 2, author: 'Hoàng Long', emoji: '◈', text: 'Thêm tuổi mới thêm nhiều kỷ niệm đẹp và những chuyến đi thú vị nhé! Luôn kiên cường tỏa sáng!', theme: 'violet', likes: 9 },
    { id: 3, author: 'Tuấn Anh', emoji: '★', text: 'Chúc bạn tuổi mới bứt phá mọi mục tiêu, công việc và cuộc sống đều thăng hoa rực rỡ!', theme: 'sunset', likes: 15 }
  ],
  en: [
    { id: 1, author: 'Emma Watson', emoji: '✦', text: 'Happiest birthday to one of the most wonderful souls! May your year ahead be pure magic!', theme: 'rose', likes: 14 },
    { id: 2, author: 'Lucas Miller', emoji: '◈', text: 'Wishing you health, endless laughter, and boundless adventures in this new chapter!', theme: 'violet', likes: 8 },
    { id: 3, author: 'Sophia Chen', emoji: '★', text: 'Keep inspiring everyone with your beautiful energy. Happy Birthday!', theme: 'emerald', likes: 19 }
  ],
  th: [
    { id: 1, author: 'พิมพ์มาดา', emoji: '✦', text: 'สุขสันต์วันเกิดนะเพื่อนรัก! ขอให้ปีนี้เต็มไปด้วยรอยยิ้ม ความสุข และความสำเร็จในทุกเรื่อง!', theme: 'rose', likes: 11 },
    { id: 2, author: 'ธนภพ', emoji: '◈', text: 'ขอให้มีความสุขมากๆ สุขภาพแข็งแรง และได้ทำตามความฝันให้สำเร็จทุกประการ!', theme: 'violet', likes: 7 },
    { id: 3, author: 'กานต์', emoji: '★', text: 'เติบโตขึ้นอีกปีอย่างงดงาม ขอให้มีแต่สิ่งดีๆ เข้ามาในชีวิตนะ!', theme: 'sunset', likes: 16 }
  ],
  zh: [
    { id: 1, author: '佳慧', emoji: '✦', text: '生日快乐！愿你的每一岁都奔走在自己的热爱里，平安喜乐，万事顺意！', theme: 'rose', likes: 15 },
    { id: 2, author: '宇轩', emoji: '◈', text: '新的一岁，愿你被满满的爱与好运包围，勇敢追光，前程似锦！', theme: 'violet', likes: 10 },
    { id: 3, author: '子墨', emoji: '★', text: '祝你岁岁年年皆胜意，愿所有的美好期许都在这一年如愿发生！', theme: 'sunset', likes: 18 }
  ],
  ja: [
    { id: 1, author: '結衣', emoji: '✦', text: 'お誕生日おめでとう！笑顔と幸せに満ちた最高の1年になりますように！', theme: 'rose', likes: 13 },
    { id: 2, author: '蓮', emoji: '◈', text: '新しい年齢のスタート、思い描くすべての夢が実を結ぶ素晴らしい日々を応援しています！', theme: 'violet', likes: 9 },
    { id: 3, author: 'さくら', emoji: '★', text: 'いつも温かい元気をありがとう！健やかで心豊かな素晴らしい一年を！', theme: 'emerald', likes: 17 }
  ],
  es: [
    { id: 1, author: 'Camila', emoji: '✦', text: '¡Feliz cumpleaños querido amigo! ¡Que este nuevo año de vida te traiga bendiciones, sonrisas y éxitos!', theme: 'rose', likes: 14 },
    { id: 2, author: 'Mateo', emoji: '◈', text: '¡Que todos tus anhelos se hagan realidad y sigas brillando con esa energía contagiosa!', theme: 'violet', likes: 11 },
    { id: 3, author: 'Valentina', emoji: '★', text: '¡A celebrar por todo lo alto! Deseándote salud, amor y un año repleto de aventuras increíbles.', theme: 'sunset', likes: 20 }
  ]
};

function getStoredWishes() {
  try {
    const raw = localStorage.getItem(GUESTBOOK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...(defaultWishes[state.currentLang] || defaultWishes.en)];
}

function saveWishes(wishes) {
  try { localStorage.setItem(GUESTBOOK_STORAGE_KEY, JSON.stringify(wishes.slice(0, 40))); } catch {}
}

function getLikedIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(LIKED_WISHES_KEY) || '[]');
    return new Set(Array.isArray(raw) ? raw.map(String) : []);
  } catch { return new Set(); }
}

function saveLikedIds(set) {
  try { localStorage.setItem(LIKED_WISHES_KEY, JSON.stringify([...set])); } catch {}
}

function renderGuestbook() {
  const grid = document.getElementById('wishes-wall-grid');
  if (!grid) return;

  const wishes = getStoredWishes();
  const likedSet = getLikedIds();
  const t = translations[state.currentLang] || translations.vi;
  grid.replaceChildren();

  wishes.forEach(item => {
    const safeTheme = String(item.theme || 'rose').replace(/[^a-z0-9_-]/gi, '') || 'rose';
    const tile = document.createElement('article');
    tile.className = `wish-tile theme-${safeTheme}`;

    const header = document.createElement('div');
    header.className = 'tile-header';
    const avatar = document.createElement('div');
    avatar.className = 'tile-avatar';
    avatar.textContent = item.emoji || '✦';
    const meta = document.createElement('div');
    meta.className = 'tile-meta';
    const author = document.createElement('div');
    author.className = 'tile-author';
    author.textContent = item.author || 'Friend';
    const sub = document.createElement('div');
    sub.className = 'tile-time';
    sub.textContent = t.guestTileSubtitle;
    meta.append(author, sub);
    header.append(avatar, meta);

    const body = document.createElement('div');
    body.className = 'tile-body';
    body.textContent = item.text || '';

    const footer = document.createElement('div');
    footer.className = 'tile-footer';

    const wishId = String(item.id || '');
    const isLiked = likedSet.has(wishId);
    const likeBtn = document.createElement('button');
    likeBtn.type = 'button';
    likeBtn.className = 'like-btn' + (isLiked ? ' liked' : '');
    likeBtn.setAttribute('aria-pressed', isLiked ? 'true' : 'false');
    likeBtn.textContent = `♥ ${Number(item.likes) || 0}`;
    likeBtn.addEventListener('click', () => {
      const currentLiked = getLikedIds();
      if (currentLiked.has(wishId)) {
        currentLiked.delete(wishId);
        item.likes = Math.max(0, (Number(item.likes) || 1) - 1);
      } else {
        currentLiked.add(wishId);
        item.likes = (Number(item.likes) || 0) + 1;
      }
      saveLikedIds(currentLiked);
      saveWishes(wishes);
      renderGuestbook();
      playSfx('pop');
    });
    footer.appendChild(likeBtn);

    if (item.isUserPost) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'delete-wish-btn';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', 'Delete wish');
      delBtn.addEventListener('click', () => {
        const nextWishes = wishes.filter(w => String(w.id) !== wishId);
        saveWishes(nextWishes);
        renderGuestbook();
      });
      footer.appendChild(delBtn);
    }

    tile.append(header, body, footer);
    grid.appendChild(tile);
  });
}

function setupGuestbook() {
  renderGuestbook();

  const form = document.getElementById('new-wish-form');
  const msgInput = document.getElementById('guest-msg');
  const charDisplay = document.getElementById('current-char');
  const emojiBtns = document.querySelectorAll('.avatar-emoji-btn');
  const colorDots = document.querySelectorAll('.color-dot');

  let selectedEmoji = '✦';
  let selectedTheme = 'rose';

  msgInput?.addEventListener('input', () => {
    if (charDisplay) charDisplay.textContent = String(msgInput.value.length);
  });

  emojiBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      emojiBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedEmoji = btn.getAttribute('data-emoji') || '✦';
      playSfx('pop');
    });
  });

  colorDots.forEach(dot => {
    dot.addEventListener('click', () => {
      colorDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      selectedTheme = dot.getAttribute('data-color') || 'rose';
      playSfx('pop');
    });
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const author = document.getElementById('guest-name')?.value.trim();
    const text = msgInput?.value.trim();
    if (!author || !text) return;

    const wishes = getStoredWishes();
    wishes.unshift({
      id: Date.now(),
      author: author.slice(0, 40),
      emoji: selectedEmoji,
      text: text.slice(0, 300),
      theme: selectedTheme,
      likes: 1,
      isUserPost: true
    });
    saveWishes(wishes);
    renderGuestbook();
    form.reset();
    if (charDisplay) charDisplay.textContent = '0';

    if (!state.motionPaused) burstConfetti(70);
    playSfx('chimes');
    showToast(translations[state.currentLang].toastWishSent, 'success');
  });
}

// ============================================================================
// 9. Polyphonic Web Audio Synthesizer & Soundboard Engine
// ============================================================================
let audioCtx = null;
let musicAnalyser = null;
let musicFreqData = null;
let musicVisRaf = 0;
let currentOscillators = [];
let musicStopTimeout = null;

const AI_MUSIC_PROMPTS = {
  classic: 'Track 01 · Warm Music Box (C Major · 92 BPM): Delicate celesta and upright felted piano waltz with sparkling bell harmonics and affectionate birthday nostalgia.',
  jazz: 'Track 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM): Walking upright bass, soulful Fender Rhodes seventh chords, brushed ride cymbal, and warm muted brass accents.',
  fanfare: 'Track 03 · Golden Royal Brass Fanfare (G Major · 116 BPM): Ceremonial French horns, triumphant trumpets, string swells, and golden chime flourishes for milestone celebrations.',
  lofi: 'Track 04 · Starlight Dream Lofi Synth (D Major · 78 BPM): Warm analog Juno pads, mellow electric piano chords, glass marimba melody, and soft midnight sub-bass.',
  carnival: 'Track 05 · Neon Carnival Festival Pop (A Major · 132 BPM): Energetic octave synth bass, glittering arpeggiated chimes, and radiant saw-lead festival celebration energy.'
};

const MELODIES = {
  classic: {
    wave: 'triangle',
    cutoff: 1450,
    loop: 2,
    notes: [
      { freq: 261.63, dur: 0.34, chord: 130.81 },
      { freq: 261.63, dur: 0.2, chord: 130.81 },
      { freq: 293.66, dur: 0.54, chord: 146.83 },
      { freq: 261.63, dur: 0.54, chord: 130.81 },
      { freq: 349.23, dur: 0.54, chord: 174.61 },
      { freq: 329.63, dur: 0.9, chord: 164.81 },
      { freq: 261.63, dur: 0.34, chord: 130.81 },
      { freq: 261.63, dur: 0.2, chord: 130.81 },
      { freq: 293.66, dur: 0.54, chord: 146.83 },
      { freq: 261.63, dur: 0.54, chord: 130.81 },
      { freq: 392.00, dur: 0.54, chord: 196.00 },
      { freq: 349.23, dur: 0.9, chord: 174.61 }
    ]
  },
  jazz: {
    wave: 'sine',
    cutoff: 1900,
    loop: 3,
    notes: [
      { freq: 349.23, dur: 0.24, chord: 174.61 },
      { freq: 440.00, dur: 0.24, chord: 220.00 },
      { freq: 466.16, dur: 0.24, chord: 233.08 },
      { freq: 523.25, dur: 0.42, chord: 261.63 },
      { freq: 440.00, dur: 0.24, chord: 220.00 },
      { freq: 587.33, dur: 0.38, chord: 293.66 },
      { freq: 523.25, dur: 0.48, chord: 261.63 },
      { freq: 392.00, dur: 0.48, chord: 196.00 }
    ]
  },
  fanfare: {
    wave: 'sawtooth',
    cutoff: 1650,
    loop: 2,
    notes: [
      { freq: 392.00, dur: 0.2, chord: 196.00 },
      { freq: 493.88, dur: 0.2, chord: 246.94 },
      { freq: 587.33, dur: 0.42, chord: 293.66 },
      { freq: 783.99, dur: 0.72, chord: 392.00 },
      { freq: 587.33, dur: 0.25, chord: 293.66 },
      { freq: 783.99, dur: 0.9, chord: 392.00 }
    ]
  },
  lofi: {
    wave: 'sine',
    cutoff: 920,
    loop: 3,
    notes: [
      { freq: 293.66, dur: 0.46, chord: 146.83 },
      { freq: 369.99, dur: 0.46, chord: 185.00 },
      { freq: 440.00, dur: 0.56, chord: 220.00 },
      { freq: 493.88, dur: 0.62, chord: 246.94 },
      { freq: 369.99, dur: 0.46, chord: 185.00 },
      { freq: 329.63, dur: 0.78, chord: 164.81 }
    ]
  },
  carnival: {
    wave: 'square',
    cutoff: 2100,
    loop: 3,
    notes: [
      { freq: 440.00, dur: 0.18, chord: 220.00 },
      { freq: 554.37, dur: 0.18, chord: 277.18 },
      { freq: 659.25, dur: 0.22, chord: 329.63 },
      { freq: 880.00, dur: 0.36, chord: 440.00 },
      { freq: 739.99, dur: 0.22, chord: 369.99 },
      { freq: 659.25, dur: 0.22, chord: 329.63 },
      { freq: 880.00, dur: 0.48, chord: 440.00 }
    ]
  }
};

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
    musicAnalyser = audioCtx.createAnalyser();
    musicAnalyser.fftSize = 64;
    musicAnalyser.smoothingTimeConstant = 0.75;
    musicAnalyser.connect(audioCtx.destination);
    musicFreqData = new Uint8Array(musicAnalyser.frequencyBinCount);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playPolyNote(ctx, freq, chordFreq, startTime, duration, waveType = 'triangle', cutoff = 1400) {
  const dest = musicAnalyser || ctx.destination;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, startTime);

  osc.type = waveType;
  osc.frequency.setValueAtTime(freq, startTime);
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(0.22, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration - 0.02);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  osc.start(startTime);
  osc.stop(startTime + duration);
  currentOscillators.push(osc);

  if (chordFreq) {
    const chordOsc = ctx.createOscillator();
    const chordGain = ctx.createGain();
    chordOsc.type = 'sine';
    chordOsc.frequency.setValueAtTime(chordFreq, startTime);
    chordGain.gain.setValueAtTime(0, startTime);
    chordGain.gain.linearRampToValueAtTime(0.11, startTime + 0.05);
    chordGain.gain.exponentialRampToValueAtTime(0.005, startTime + duration - 0.02);
    chordOsc.connect(chordGain);
    chordGain.connect(dest);
    chordOsc.start(startTime);
    chordOsc.stop(startTime + duration);
    currentOscillators.push(chordOsc);
  }
}

function startMusicVisualizerLoop() {
  if (musicVisRaf || !state.isMusicPlaying || state.motionPaused) return;
  const bars = [...document.querySelectorAll('#musicVisualizer .bar')];
  if (bars.length === 0) return;

  function step() {
    if (!state.isMusicPlaying || state.motionPaused) {
      musicVisRaf = 0;
      return;
    }
    if (musicAnalyser && musicFreqData) {
      musicAnalyser.getByteFrequencyData(musicFreqData);
    }
    const t = performance.now() * 0.005;
    bars.forEach((bar, i) => {
      const fft = musicFreqData ? musicFreqData[(i * 2) % musicFreqData.length] / 255 : 0;
      const proc = 0.25 + 0.55 * Math.abs(Math.sin(t + i * 0.45));
      const scale = Math.max(0.18, Math.min(1, fft > 0.05 ? fft : proc));
      bar.style.transform = `scaleY(${scale.toFixed(3)})`;
    });
    musicVisRaf = requestAnimationFrame(step);
  }
  musicVisRaf = requestAnimationFrame(step);
}

function stopMusicVisualizerLoop() {
  if (musicVisRaf) {
    cancelAnimationFrame(musicVisRaf);
    musicVisRaf = 0;
  }
  document.querySelectorAll('#musicVisualizer .bar').forEach((bar) => {
    bar.style.transform = 'scaleY(0.18)';
  });
}

function playMelody() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const trackKey = state.currentTrack || 'classic';
  const trackDef = MELODIES[trackKey] || MELODIES.classic;
  stopMelody();

  state.isMusicPlaying = true;
  updateMusicUi(true);
  startMusicVisualizerLoop();

  let currentTime = ctx.currentTime + 0.08;
  const loopCount = trackDef.loop || 2;
  for (let r = 0; r < loopCount; r++) {
    trackDef.notes.forEach(n => {
      playPolyNote(ctx, n.freq, n.chord, currentTime, n.dur, trackDef.wave, trackDef.cutoff);
      currentTime += n.dur + 0.04;
    });
    currentTime += 0.3;
  }

  musicStopTimeout = setTimeout(stopMelody, (currentTime - ctx.currentTime) * 1000);
}

function stopMelody() {
  state.isMusicPlaying = false;
  updateMusicUi(false);
  stopMusicVisualizerLoop();
  if (musicStopTimeout) { clearTimeout(musicStopTimeout); musicStopTimeout = null; }
  currentOscillators.forEach(osc => { try { osc.stop(); } catch {} });
  currentOscillators = [];
}

function updateMusicUi(isPlaying) {
  const musicVisualizer = document.getElementById('musicVisualizer');
  const navMusicBtn = document.getElementById('nav-music-btn');
  const musicBtnText = document.getElementById('music-btn-text');
  const t = translations[state.currentLang] || translations.vi;

  musicVisualizer?.classList.toggle('playing', isPlaying);
  navMusicBtn?.classList.toggle('playing', isPlaying);
  if (musicBtnText) musicBtnText.textContent = isPlaying ? t.btnMusicStop : t.btnMusicPlay;
}

function playSfx(type) {
  state.lastSfxPlayed = { type, at: Date.now() };
  state.sfxHistory.push(type);
  if (state.sfxHistory.length > 30) state.sfxHistory.shift();
  if (!state.soundFxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  switch (type) {
    case 'blow': {
      const bufferSize = Math.floor(ctx.sampleRate * 0.35);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      noise.start(now);
      break;
    }
    case 'horn': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.32);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.32);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.32);
      break;
    }
    case 'pop': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.12);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.12);
      break;
    }
    case 'cheers': {
      [523.25, 659.25, 783.99].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.05);
        gain.gain.setValueAtTime(0.14, now + i * 0.05);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.05); osc.stop(now + 0.6);
      });
      break;
    }
    case 'chimes': {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.18, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.005, now + i * 0.08 + 0.45);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 0.5);
      });
      break;
    }
    case 'card_open': {
      [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.075);
        gain.gain.setValueAtTime(0.2, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.004, now + i * 0.075 + 0.65);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(now + i * 0.075); osc.stop(now + i * 0.075 + 0.68);
      });
      break;
    }
  }
}

function updateActivePromptPanel() {
  const badge = document.getElementById('active-prompt-badge');
  const body = document.getElementById('active-ai-prompt-text');
  const trackKey = state.currentTrack || 'classic';
  if (badge) badge.textContent = `AI MUSIC PROMPT · ${trackKey.toUpperCase()}`;
  if (body) body.textContent = AI_MUSIC_PROMPTS[trackKey] || AI_MUSIC_PROMPTS.classic;
}

function setupAudioEngine() {
  const toggleMusic = () => (state.isMusicPlaying ? stopMelody() : playMelody());
  document.getElementById('musicBtn')?.addEventListener('click', toggleMusic);
  document.getElementById('nav-music-btn')?.addEventListener('click', toggleMusic);

  document.getElementById('track-select')?.addEventListener('change', (e) => {
    state.currentTrack = e.target.value;
    updateActivePromptPanel();
    if (state.isMusicPlaying) playMelody();
  });

  const promptPanel = document.getElementById('ai-prompts-panel');
  const togglePromptsBtn = document.getElementById('toggle-ai-prompts-btn');
  togglePromptsBtn?.addEventListener('click', () => {
    if (!promptPanel) return;
    const willOpen = promptPanel.hidden;
    promptPanel.hidden = !willOpen;
    togglePromptsBtn.setAttribute('aria-expanded', String(willOpen));
    updateActivePromptPanel();
  });
  document.getElementById('copy-ai-prompt-btn')?.addEventListener('click', () => {
    const text = AI_MUSIC_PROMPTS[state.currentTrack || 'classic'] || '';
    navigator.clipboard?.writeText(text).then(() => showToast('Đã sao chép AI Music Prompt!', 'success')).catch(() => {});
  });
  updateActivePromptPanel();

  const sfxToggle = document.getElementById('sfx-toggle');
  sfxToggle?.addEventListener('click', () => {
    state.soundFxEnabled = !state.soundFxEnabled;
    sfxToggle.setAttribute('aria-pressed', state.soundFxEnabled ? 'true' : 'false');
    const t = translations[state.currentLang] || translations.vi;
    const lbl = document.getElementById('sfx-label');
    if (lbl) lbl.textContent = state.soundFxEnabled ? t.navSfxOn : t.navSfxOff;
    showToast(state.soundFxEnabled ? t.toastSoundOn : t.toastSoundOff, 'info');
  });

  document.getElementById('sfx-btn-horn')?.addEventListener('click', () => playSfx('horn'));
  document.getElementById('sfx-btn-pop')?.addEventListener('click', () => playSfx('pop'));
  document.getElementById('sfx-btn-cheers')?.addEventListener('click', () => playSfx('cheers'));
  document.getElementById('sfx-btn-chimes')?.addEventListener('click', () => playSfx('chimes'));
}

// ============================================================================
// 10. Delta-Time 60-120FPS Canvas Engine + Offscreen Sprites + True RAF Sleep
// ============================================================================
let currentFps = 60;
let fpsFrameCount = 0;
let fpsLastSample = 0;
let perfEcoMode = false;

const confettiCanvas = document.getElementById('confetti-canvas');
const confettiCtx = confettiCanvas?.getContext('2d');
const confettiColors = ['#df5d86', '#d4a85e', '#9d94e8', '#58b89c', '#f4eee8'];

let confettiW = 0, confettiH = 0;
let confettiPieces = [];
let burstPieces = [];
let confettiRafId = 0;
let confettiPrevTs = 0;

class ConfettiPiece {
  constructor() { this.reset(true); }
  reset(initial = false) {
    this.x = Math.random() * confettiW;
    this.y = initial ? Math.random() * confettiH : -16;
    this.size = Math.random() * 7 + 4;
    this.speedY = Math.random() * 1.4 + 0.7;
    this.speedX = (Math.random() - 0.5) * 0.8;
    this.rotation = Math.random() * 360;
    this.rotationSpeed = (Math.random() - 0.5) * 3.5;
    this.color = confettiColors[Math.floor(Math.random() * confettiColors.length)];
    this.opacity = Math.random() * 0.45 + 0.25;
  }
  update(dt) {
    this.y += this.speedY * dt;
    this.x += (this.speedX + Math.sin(this.y * 0.015) * 0.3) * dt;
    this.rotation += this.rotationSpeed * dt;
    if (this.y > confettiH + 20) this.reset(false);
  }
  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate((this.rotation * Math.PI) / 180);
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.color;
    ctx.fillRect(-this.size * 0.5, -this.size * 0.25, this.size, this.size * 0.5);
    ctx.restore();
  }
}

function sizeCanvas(canvas, ctx) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h };
}

function confettiTick(now) {
  if (document.hidden || state.motionPaused) {
    confettiRafId = 0;
    return;
  }
  const dt = confettiPrevTs ? Math.min((now - confettiPrevTs) / 16.6667, 2.5) : 1;
  confettiPrevTs = now;

  fpsFrameCount++;
  if (!fpsLastSample) fpsLastSample = now;
  const elapsed = now - fpsLastSample;
  if (elapsed >= 1000) {
    currentFps = Math.min(120, Math.max(1, Math.round((fpsFrameCount * 1000) / elapsed)));
    const avgMs = (elapsed / fpsFrameCount).toFixed(1);
    fpsFrameCount = 0;
    fpsLastSample = now;
    const fpsEl = document.getElementById('fps-value-display');
    if (fpsEl) fpsEl.textContent = `${currentFps} FPS · ${avgMs}ms`;
  }

  confettiCtx.clearRect(0, 0, confettiW, confettiH);

  const budget = (perfEcoMode || currentFps < 48) ? Math.min(confettiPieces.length, 18) : confettiPieces.length;
  for (let i = 0; i < budget; i++) {
    confettiPieces[i].update(dt);
    confettiPieces[i].draw(confettiCtx);
  }

  for (let i = burstPieces.length - 1; i >= 0; i--) {
    const b = burstPieces[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vy += 0.14 * dt;
    b.opacity -= 0.012 * dt;
    b.rotation += b.rotSpeed * dt;
    if (b.opacity <= 0) { burstPieces.splice(i, 1); continue; }

    confettiCtx.save();
    confettiCtx.translate(b.x, b.y);
    confettiCtx.rotate((b.rotation * Math.PI) / 180);
    confettiCtx.globalAlpha = Math.max(0, b.opacity);
    confettiCtx.fillStyle = b.color;
    confettiCtx.fillRect(-b.size * 0.5, -b.size * 0.25, b.size, b.size * 0.5);
    confettiCtx.restore();
  }

  confettiRafId = requestAnimationFrame(confettiTick);
}

function startConfettiLoop() {
  if (!confettiCanvas || !confettiCtx || confettiRafId || document.hidden || state.motionPaused) return;
  confettiPrevTs = 0;
  fpsLastSample = 0;
  fpsFrameCount = 0;
  confettiRafId = requestAnimationFrame(confettiTick);
}

function stopConfettiLoop() {
  if (confettiRafId) { cancelAnimationFrame(confettiRafId); confettiRafId = 0; }
  if (confettiCtx) confettiCtx.clearRect(0, 0, confettiW, confettiH);
}

function initConfetti() {
  if (!confettiCanvas || !confettiCtx) return;
  const dims = sizeCanvas(confettiCanvas, confettiCtx);
  confettiW = dims.w; confettiH = dims.h;
  confettiPieces = Array.from({ length: 34 }, () => new ConfettiPiece());

  window.addEventListener('resize', () => {
    const d = sizeCanvas(confettiCanvas, confettiCtx);
    confettiW = d.w; confettiH = d.h;
  });
  startConfettiLoop();
}

function burstConfetti(count = 80) {
  if (!confettiCanvas || state.motionPaused) return;
  const cx = confettiW / 2;
  const cy = confettiH * 0.45;
  const effectiveCount = (perfEcoMode || currentFps < 48) ? Math.min(count, 40) : count;
  for (let i = 0; i < effectiveCount; i++) {
    const angle = (Math.PI * 2 * i) / effectiveCount;
    const velocity = Math.random() * 8 + 3.5;
    burstPieces.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * velocity + (Math.random() * 2 - 1),
      vy: Math.sin(angle) * velocity - 3.5,
      size: Math.random() * 10 + 5,
      color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
      rotation: Math.random() * 360,
      rotSpeed: Math.random() * 10 - 5,
      opacity: 1
    });
  }
}

// --- Offscreen-Sprite Fireworks Engine ---
const fireworksCanvas = document.getElementById('fireworks-canvas');
const fireworksCtx = fireworksCanvas?.getContext('2d');
let fwW = 0, fwH = 0;
let fireworksParticles = [];
let fireworksRafId = 0;
let fwPrevTs = 0;
const fireworkSprites = new Map();

function getFireworkSprite(color) {
  if (fireworkSprites.has(color)) return fireworkSprites.get(color);
  const sc = document.createElement('canvas');
  sc.width = 32; sc.height = 32;
  const sctx = sc.getContext('2d');
  const g = sctx.createRadialGradient(16, 16, 0, 16, 16, 14);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.28, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = g;
  sctx.fillRect(0, 0, 32, 32);
  fireworkSprites.set(color, sc);
  return sc;
}

class FireworkParticle {
  constructor(x, y, color) {
    this.x = x; this.y = y; this.color = color;
    this.sprite = getFireworkSprite(color);
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5.5 + 2;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.alpha = 1;
    this.decay = Math.random() * 0.018 + 0.014;
    this.gravity = 0.08;
  }
  update(dt) {
    const drag = Math.pow(0.96, dt);
    this.vx *= drag;
    this.vy = this.vy * drag + this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.alpha -= this.decay * dt;
  }
  draw(ctx) {
    ctx.globalAlpha = Math.max(0, this.alpha);
    ctx.drawImage(this.sprite, this.x - 10, this.y - 10, 20, 20);
  }
}

function fireworksTick(now) {
  if (document.hidden || state.motionPaused || fireworksParticles.length === 0) {
    fireworksRafId = 0;
    if (fireworksParticles.length === 0 && fireworksCtx) fireworksCtx.clearRect(0, 0, fwW, fwH);
    return;
  }
  const dt = fwPrevTs ? Math.min((now - fwPrevTs) / 16.6667, 2.5) : 1;
  fwPrevTs = now;

  fireworksCtx.clearRect(0, 0, fwW, fwH);
  for (let i = fireworksParticles.length - 1; i >= 0; i--) {
    const p = fireworksParticles[i];
    p.update(dt);
    if (p.alpha <= 0) { fireworksParticles.splice(i, 1); continue; }
    p.draw(fireworksCtx);
  }
  fireworksCtx.globalAlpha = 1;
  fireworksRafId = requestAnimationFrame(fireworksTick);
}

function startFireworksLoop() {
  if (!fireworksCanvas || !fireworksCtx || fireworksRafId || document.hidden || state.motionPaused) return;
  fwPrevTs = 0;
  fireworksRafId = requestAnimationFrame(fireworksTick);
}

function stopFireworksLoop() {
  if (fireworksRafId) { cancelAnimationFrame(fireworksRafId); fireworksRafId = 0; }
  if (fireworksCtx) fireworksCtx.clearRect(0, 0, fwW, fwH);
}

function initFireworks() {
  if (!fireworksCanvas || !fireworksCtx) return;
  const dims = sizeCanvas(fireworksCanvas, fireworksCtx);
  fwW = dims.w; fwH = dims.h;
  window.addEventListener('resize', () => {
    const d = sizeCanvas(fireworksCanvas, fireworksCtx);
    fwW = d.w; fwH = d.h;
  });
}

function launchFireworks(bursts = 3) {
  if (!fireworksCanvas || state.motionPaused) return;
  const colors = ['#df5d86', '#d4a85e', '#58b89c', '#9d94e8', '#f4eee8'];
  const particlePerBurst = (perfEcoMode || currentFps < 48) ? 34 : 54;
  for (let b = 0; b < bursts; b++) {
    setTimeout(() => {
      if (state.motionPaused) return;
      const x = Math.random() * (fwW * 0.78) + fwW * 0.11;
      const y = Math.random() * (fwH * 0.48) + fwH * 0.12;
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < particlePerBurst; i++) fireworksParticles.push(new FireworkParticle(x, y, color));
      playSfx('pop');
      startFireworksLoop();
    }, b * 280);
  }
}

// ============================================================================
// 11. Scroll Reveal Observer
// ============================================================================
function initScrollObserver() {
  const targets = document.querySelectorAll('[data-animate]');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('visible'));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, { threshold: 0.08 });
  targets.forEach(el => observer.observe(el));
}

// ============================================================================
// 12. Native <dialog> Personalizer & Controls
// ============================================================================
function setupModal() {
  const modal = document.getElementById('personalizer-modal');
  const openBtn = document.getElementById('open-personalizer-btn');
  const closeBtn = document.getElementById('close-modal-btn');
  const previewBtn = document.getElementById('preview-card-btn');
  const copyShareBtn = document.getElementById('copy-and-share-btn');
  const copyLinkBtn = document.getElementById('copy-link-btn');

  if (modal) {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = modal.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      modal.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
      modal.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) modal.close();
        pressedOutside = false;
      });
    }
    modal.addEventListener('close', () => { modal.returnValue = ''; });
  }

  openBtn?.addEventListener('click', () => {
    const incToggle = document.getElementById('include-cake-toggle');
    if (incToggle) incToggle.checked = Boolean(state.includeCake);
    renderCakeVisuals();
    updateGeneratedLink();
    if (modal && typeof modal.showModal === 'function') modal.showModal();
    playSfx('pop');
  });

  document.getElementById('include-cake-toggle')?.addEventListener('change', (e) => {
    state.lastCardId = null;
    state.includeCake = Boolean(e.target.checked);
    renderCakeVisuals();
    updateGeneratedLink();
  });

  closeBtn?.addEventListener('click', () => {
    if (modal && typeof modal.close === 'function') modal.close();
  });

  const customWishMsg = document.getElementById('custom-wish-message');
  const presetsMap = {
    warm: {
      vi: "Chúc bạn tuổi mới luôn an yên, mạnh khỏe và được bao bọc trong tình yêu thương ấm áp của gia đình và bạn bè!",
      en: "Wishing you peace, radiant health, and boundless warmth surrounded by the ones who cherish you most!",
      th: "ขอให้เธอมีสุขภาพที่แข็งแรง มีความสุขและอบอุ่นหัวใจในทุกๆ วันของชีวิต!",
      zh: "愿你新的一岁健康平安，被爱包围，岁岁常欢愉，万事皆顺意！",
      ja: "新しい一年が温かい愛とたくさんの笑顔で満たされますように！",
      es: "¡Te deseo paz, salud radiante y mucho amor rodeado de las personas que más te quieren!"
    },
    funny: {
      vi: "Chúc mừng sinh nhật! Thêm một tuổi chỉ là thêm chút kinh nghiệm ngầu hơn thôi, không hề già đi nhé!",
      en: "Happy Birthday! You are not getting older, you are just leveling up into a legendary vintage masterpiece!",
      th: "สุขสันต์วันเกิด! อายุเพิ่มขึ้นก็แค่เก่งขึ้นและเท่ขึ้นอีกระดับ ไม่ได้แก่ลงเลย!",
      zh: "生日快乐！年龄不过是个数字，今天起你就是限量珍藏版传奇大师！",
      ja: "お誕生日おめでとう！年を取ったんじゃない、伝説のマスターピースにレベルアップしただけだよ！",
      es: "¡Feliz cumpleaños! No te estás haciendo mayor, solo estás subiendo de nivel como una obra maestra!"
    },
    inspirational: {
      vi: "Chúc bạn luôn giữ vững ngọn lửa nhiệt huyết, tự tin vượt qua mọi sóng gió để chạm đến những đỉnh cao rực rỡ!",
      en: "May your fiery passion light the way to conquering every bold peak and turning every dream into triumphant reality!",
      th: "ขอให้เปลวไฟแห่งความมุ่งมั่นนำพาเธอไปสู่ความสำเร็จอันยิ่งใหญ่ในทุกย่างก้าว!",
      zh: "愿你胸怀壮志，乘风破浪，在新的一岁里书写属于自己的辉煌篇章！",
      ja: "情熱の炎を胸に、どんな困難も乗り越えて栄光の頂点を掴み取ってください！",
      es: "¡Que tu pasión indomable te guíe para conquistar cada cima y convertir cada sueño en realidad!"
    },
    romantic: {
      vi: "Cảm ơn vì đã xuất hiện và làm thế giới này trở nên dịu dàng, rực rỡ hơn. Chúc mừng sinh nhật người đặc biệt!",
      en: "Thank you for existing and making this world an infinitely brighter, softer place. Happy birthday, special one!",
      th: "ขอบคุณที่เข้ามาทำให้โลกนี้น่าอยู่และสดใสขึ้น สุขสันต์วันเกิดคนพิเศษ!",
      zh: "感谢你的出现，让世界变得更加温柔而明媚。亲爱的，生日快乐！",
      ja: "あなたがいてくれるだけで世界はこんなにも優しい。特別なお誕生日おめでとう！",
      es: "¡Gracias por existir y hacer que este mundo sea infinitamente más brillante! ¡Feliz cumpleaños, persona especial!"
    }
  };

  document.querySelectorAll('.preset-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const type = pill.getAttribute('data-preset');
      if (customWishMsg && presetsMap[type]) {
        customWishMsg.value = presetsMap[type][state.currentLang] || presetsMap[type].en;
        updateGeneratedLink();
        playSfx('pop');
      }
    });
  });

  ['custom-recipient-name', 'custom-age', 'custom-sender-name', 'custom-wish-message'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      state.lastCardId = null;
      updateGeneratedLink();
    });
  });

  previewBtn?.addEventListener('click', applyPersonalization);

  async function copyShareLink(saveToApi = true) {
    const input = document.getElementById('generated-share-link');
    if (!input) return;
    if (saveToApi) {
      await saveCardToBackendOrFallback();
    }
    input.select();
    navigator.clipboard?.writeText(input.value).then(() => {
      showToast(translations[state.currentLang].toastLinkCopied, 'success');
      playSfx('chimes');
    }).catch(() => {
      showToast('Link ready! Please copy manually.', 'info');
    });
  }

  copyLinkBtn?.addEventListener('click', () => copyShareLink(true));
  copyShareBtn?.addEventListener('click', async () => {
    applyPersonalization();
    await copyShareLink(true);
  });

  document.getElementById('celebrate-footer-btn')?.addEventListener('click', () => {
    launchFireworks(5);
    burstConfetti(120);
  });
}

// ============================================================================
// 12b. Offline Service Worker, Motion Sync & Network Telemetry
// ============================================================================
function setupOfflineAndMotionEngine() {
  const fpsPill = document.getElementById('fps-status-pill');
  const netStatusEl = document.getElementById('net-status-text');

  fpsPill?.addEventListener('click', () => {
    perfEcoMode = !perfEcoMode;
    showToast(perfEcoMode ? 'Eco 60FPS Stabilizer Enabled' : 'High Visual FX Mode Enabled', 'info');
  });

  function updateNetworkIndicator() {
    const online = navigator.onLine !== false;
    if (netStatusEl) netStatusEl.textContent = online ? 'ONLINE' : 'OFFLINE READY';
    fpsPill?.classList.toggle('offline', !online);
  }
  window.addEventListener('online', updateNetworkIndicator);
  window.addEventListener('offline', updateNetworkIndicator);
  updateNetworkIndicator();

  document.getElementById('motion-toggle-btn')?.addEventListener('click', () => {
    setMotionPaused(!state.motionPaused, true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopConfettiLoop();
      stopFireworksLoop();
    } else if (!state.motionPaused) {
      startConfettiLoop();
      if (fireworksParticles.length > 0) startFireworksLoop();
    }
  });

  window.addEventListener('storage', (e) => {
    if (e.key === MOTION_KEY) setMotionPaused(e.newValue === 'paused', false);
  });

  window.addEventListener('message', (e) => {
    if (e.origin !== window.location.origin) return;
    if (e.data && e.data.type === 'AUG_MOTION_SYNC') {
      setMotionPaused(Boolean(e.data.paused), false);
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

window.__birthdayDebug = {
  getCakeConfig: () => getNormalizedCakePayload(),
  getCakeCatalogCounts: () => ({
    basicTiers: CAKE_CATALOG.basic.tiers.length * CAKE_CATALOG.basic.variants.length,
    basicBases: CAKE_CATALOG.basic.bases.length * CAKE_CATALOG.basic.variants.length,
    basicDecors: CAKE_CATALOG.basic.decors.length * CAKE_CATALOG.basic.variants.length,
    basicTotal: (CAKE_CATALOG.basic.tiers.length + CAKE_CATALOG.basic.bases.length + CAKE_CATALOG.basic.decors.length) * CAKE_CATALOG.basic.variants.length,
    christmasTotal: CAKE_CATALOG.special.christmas.tiers.length + CAKE_CATALOG.special.christmas.bases.length + CAKE_CATALOG.special.christmas.decors.length,
    tetTotal: CAKE_CATALOG.special.tet.tiers.length + CAKE_CATALOG.special.tet.bases.length + CAKE_CATALOG.special.tet.decors.length
  }),
  getTracks: () => Object.keys(MELODIES),
  getAiPrompts: () => ({ ...AI_MUSIC_PROMPTS }),
  getCardState: () => ({
    to: state.recipientName,
    from: state.senderName,
    age: state.age,
    message: state.customMessage,
    lang: state.currentLang,
    includeCake: state.includeCake,
    lastCardId: state.lastCardId
  }),
  getLastVoiceUtterance: () => state.lastVoiceUtterance,
  getLastSfxPlayed: () => state.lastSfxPlayed,
  getSfxHistory: () => [...state.sfxHistory],
  speakGiftGreeting: (lang) => speakGiftGreeting(lang)
};

// ============================================================================
// 13. DOM Ready Initialization
// ============================================================================
window.addEventListener('DOMContentLoaded', async () => {
  try {
    const initialPaused = localStorage.getItem(MOTION_KEY) === 'paused' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.motionPaused = initialPaused;
    if (initialPaused) document.documentElement.setAttribute('data-motion', 'paused');
  } catch {}

  const langSelect = document.getElementById('lang-select');
  if (langSelect) {
    langSelect.addEventListener('change', (e) => {
      updateLanguage(e.target.value);
      try { localStorage.setItem('birthday_lang_pref', e.target.value); } catch {}
    });
    const savedLang = localStorage.getItem('birthday_lang_pref') || 'vi';
    langSelect.value = savedLang;
    state.currentLang = savedLang;
  }

  initConfetti();
  initFireworks();
  initScrollObserver();

  setupCakeAndCandles();
  setupCakeDesigner();
  setupGiftBox();
  setupPhotoBooth();
  setupGuestbook();
  setupAudioEngine();
  setupModal();
  setupOfflineAndMotionEngine();

  await loadUrlPersonalization();
  setMotionPaused(state.motionPaused, false);

  const host = window.location.hostname.toLowerCase();
  const isStandaloneNetlify = /\.netlify\.app$/i.test(host) && host !== 'museum-frontend-1305.netlify.app';
  if (isStandaloneNetlify) {
    const hubLink = document.getElementById('exhibition-hub-link');
    if (hubLink) hubLink.href = 'https://museum-frontend-1305.netlify.app/';
    const standaloneMap = {
      '/': 'https://museum-frontend-1305.netlify.app/',
      './': 'https://museum-frontend-1305.netlify.app/',
      '../': 'https://museum-frontend-1305.netlify.app/',
      '../index.html': 'https://museum-frontend-1305.netlify.app/',
      '../Day%20Night%20Website/index.html': 'https://clock-time-1305.netlify.app/',
      '../game-2048.html': 'https://museum-frontend-1305.netlify.app/game-2048.html',
      '../game-2048': 'https://museum-frontend-1305.netlify.app/game-2048.html',
      '../credits.html': 'https://museum-frontend-1305.netlify.app/credits.html',
      '../credits': 'https://museum-frontend-1305.netlify.app/credits.html'
    };
    document.querySelectorAll('.footer-links a').forEach((a) => {
      const rawHref = a.getAttribute('href') || '';
      if (standaloneMap[rawHref]) a.href = standaloneMap[rawHref];
    });
  }
});
