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
    musicSelectLabel: "Giai điệu biểu diễn (3 Nhạc hệ thống + 5 AI Music Studio):",
    optgroupSystemTracks: "Nhạc hệ thống cơ bản (3 bài)",
    optgroupAiTracks: "AI Music Studio (5 bài kèm Prompt)",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "Xem AI Music Prompts (5 Tracks)",
    aiPromptsBtnHide: "Ẩn AI Music Prompts (5 Tracks)",
    copyPromptBtn: "Sao chép Prompt",
    playTrackBtn: "Phát bài này",
    stopTrackBtn: "Dừng phát",
    toastPromptCopied: "Đã sao chép AI Music Prompt!",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "Bài nhạc hệ thống cổ điển — chạm từng thẻ AI Studio bên dưới để xem đầy đủ 5 AI Music Prompts và phát trực tiếp.",
    toneMoodLabel: "Tone & Mood",
    instrumentationLabel: "Nhạc cụ",
    promptLabel: "Prompt",
    btnMusicPlay: "Phát nhạc mừng sinh nhật",
    btnMusicStop: "Dừng phát nhạc",
    sfxHeading: "Bàn Phím Tiếng Động Tiệc Tùng:",
    sfxHorn: "Kèn tiệc",
    sfxPop: "Nổ bóng",
    sfxCheers: "Vỗ tay & reo hò",
    sfxChimes: "Chuông phép thuật",
    footerFireworks: "Bắn pháo hoa rực rỡ!",
    footerText: "Chế tác với niềm vui mừng sinh nhật và chuẩn mực Web hiện đại",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "Nhạc nền thiệp (8 giai điệu):",
    modalIncludeCake: "Đính kèm bánh kem đang thiết kế vào thiệp",
    modalCakeAttachedPrefix: "Đang đính kèm:",
    modalCakeDetached: "Chưa đính kèm bánh kem (chỉ gửi thiệp).",
    modalLabelShareLink: "Đường dẫn chia sẻ thiệp:",
    modalBtnCopy: "Sao chép",
    modalBtnPreview: "Xem trước ngay",
    modalBtnCopyShare: "Sao chép & Gửi tặng",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "Thiết Kế Bánh Kem Tùy Chỉnh",
    basicFrameBadge: "CƠ BẢN · 75 LỰA CHỌN",
    basicFrameHeading: "Bộ Sưu Tập Cơ Bản",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "Tầng bánh (5 kiểu × 5 biến thể = 25)",
    basicBaseLabel: "Nền kem & cốt bánh (5 vị × 5 sắc độ = 25)",
    basicDecorLabel: "Trang trí nghệ thuật (5 mẫu × 5 góc độ = 25)",
    specialFrameBadge: "SPECIAL · GIÁNG SINH & TẾT",
    specialFrameHeading: "Phiên Bản Lễ Hội Đặc Biệt",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "Giáng Sinh (15 mẫu)",
    tabTet: "Tết Nguyên Đán (15 mẫu)",
    specialTierLabel: "Tầng Special (5)",
    specialBaseLabel: "Nền Special (5)",
    specialDecorLabel: "Trang trí Special (5)",
    summaryBasicTag: "Cơ bản",
    summarySpecialXmas: "Special Giáng Sinh",
    summarySpecialTet: "Special Tết",
    crestSpecialXmas: "SPECIAL · GIÁNG SINH",
    crestSpecialTet: "SPECIAL · TẾT NGUYÊN ĐÁN",
    voiceLangLabel: "Giọng đọc đa ngôn ngữ:",
    voiceAutoOption: "Auto (Theo thiệp / trình duyệt)",
    voiceReplayBtn: "Nghe lời chúc",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "Bạn vừa nhận được một tấm thiệp sinh nhật!",
    receiverFromWithSender: "Gửi từ {from} dành riêng cho {to}",
    receiverFromAnon: "Một tấm thiệp đặc biệt dành tặng {to}",
    receiverDefaultRecipient: "bạn",
    receiverCakePrefix: "Kèm bánh kem:",
    receiverOpenBtn: "Mở Thiệp & Nhận Quà",
    toastCopyManual: "Link đã sẵn sàng! Vui lòng sao chép thủ công.",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "Đã bật ổn định Eco 60FPS",
    ecoModeOff: "Đã bật chế độ hiệu ứng cao",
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
    musicSelectLabel: "Melody to Perform (3 System + 5 AI Music Studio):",
    optgroupSystemTracks: "System Basic Tracks (3)",
    optgroupAiTracks: "AI Music Studio (5 Tracks with Prompts)",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "Show AI Music Prompts (5 Tracks)",
    aiPromptsBtnHide: "Hide AI Music Prompts (5 Tracks)",
    copyPromptBtn: "Copy Prompt",
    playTrackBtn: "Play Track",
    stopTrackBtn: "Stop",
    toastPromptCopied: "AI Music Prompt copied!",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "System basic arrangement — select any AI Music Studio card below to inspect all 5 verbatim AI Music Prompts and play live.",
    toneMoodLabel: "Tone & Mood",
    instrumentationLabel: "Instrumentation",
    promptLabel: "Prompt",
    btnMusicPlay: "Play Birthday Song",
    btnMusicStop: "Stop Music",
    sfxHeading: "Party Sound Effects Board:",
    sfxHorn: "Party Horn",
    sfxPop: "Balloon Pop",
    sfxCheers: "Applause & Cheers",
    sfxChimes: "Magic Chimes",
    footerFireworks: "Launch Grand Fireworks!",
    footerText: "Crafted with architectural care and celebration joy",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "Background Track (8 Melodies):",
    modalIncludeCake: "Attach your custom-designed cake to this card",
    modalCakeAttachedPrefix: "Attached cake:",
    modalCakeDetached: "No cake attached (card message only).",
    modalLabelShareLink: "Shareable Card URL:",
    modalBtnCopy: "Copy",
    modalBtnPreview: "Preview Now",
    modalBtnCopyShare: "Copy & Share Link",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "Custom Celebration Cake Designer",
    basicFrameBadge: "BASIC · 75 OPTIONS",
    basicFrameHeading: "Basic Collection",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "Cake Tiers (5 shapes × 5 variants = 25)",
    basicBaseLabel: "Cream & Sponge Base (5 flavors × 5 shades = 25)",
    basicDecorLabel: "Artisan Decor (5 styles × 5 finishes = 25)",
    specialFrameBadge: "SPECIAL · CHRISTMAS & TET",
    specialFrameHeading: "Special Holiday Editions",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "Christmas (15 options)",
    tabTet: "Lunar New Year · Tet (15 options)",
    specialTierLabel: "Special Tiers (5)",
    specialBaseLabel: "Special Bases (5)",
    specialDecorLabel: "Special Decors (5)",
    summaryBasicTag: "Basic",
    summarySpecialXmas: "Special Christmas",
    summarySpecialTet: "Special Tet",
    crestSpecialXmas: "SPECIAL · CHRISTMAS",
    crestSpecialTet: "SPECIAL · LUNAR NEW YEAR",
    voiceLangLabel: "Multilingual Voice Greeting:",
    voiceAutoOption: "Auto (Card / Browser Language)",
    voiceReplayBtn: "Listen to Wish",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "You received a personalized birthday card!",
    receiverFromWithSender: "From {from} especially for {to}",
    receiverFromAnon: "A special birthday card crafted for {to}",
    receiverDefaultRecipient: "you",
    receiverCakePrefix: "Attached Cake:",
    receiverOpenBtn: "Open Card & Unwrap Joy",
    toastCopyManual: "Link ready! Please copy manually.",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "Eco 60FPS Stabilizer Enabled",
    ecoModeOff: "High Visual FX Mode Enabled",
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
    musicSelectLabel: "ทำนองเพลงที่ต้องการบรรเลง (3 พื้นฐาน + 5 AI Studio):",
    optgroupSystemTracks: "เพลงพื้นฐานของระบบ (3 เพลง)",
    optgroupAiTracks: "AI Music Studio (5 เพลงพร้อม Prompt)",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "แสดง AI Music Prompts (5 เพลง)",
    aiPromptsBtnHide: "ซ่อน AI Music Prompts (5 เพลง)",
    copyPromptBtn: "คัดลอก Prompt",
    playTrackBtn: "เล่นเพลงนี้",
    stopTrackBtn: "หยุดเล่น",
    toastPromptCopied: "คัดลอก AI Music Prompt แล้ว!",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "ทำนองพื้นฐานของระบบ — เลือกการ์ด AI Music Studio ด้านล่างเพื่อดู AI Music Prompt ทั้ง 5 เพลงและเล่นสด",
    toneMoodLabel: "อารมณ์และโทนเสียง",
    instrumentationLabel: "เครื่องดนตรี",
    promptLabel: "Prompt",
    btnMusicPlay: "เล่นเพลงวันเกิด",
    btnMusicStop: "หยุดเพลง",
    sfxHeading: "แป้นเสียงเอฟเฟกต์ปาร์ตี้:",
    sfxHorn: "แตรปาร์ตี้",
    sfxPop: "ลูกโป่งแตก",
    sfxCheers: "ปรบมือและส่งเสียงเชียร์",
    sfxChimes: "เสียงกระดิ่งเวทมนตร์",
    footerFireworks: "จุดพลุดอกไม้ไฟสุดอลังการ!",
    footerText: "สร้างด้วยความประณีตและความสุขในวันเกิด",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "เพลงประกอบการ์ด (8 ทำนอง):",
    modalIncludeCake: "แนบเค้กวันเกิดที่ออกแบบไว้ไปกับการ์ด",
    modalCakeAttachedPrefix: "เค้กที่แนบ:",
    modalCakeDetached: "ไม่ได้แนบเค้ก (ส่งเฉพาะการ์ดอวยพร)",
    modalLabelShareLink: "ลิงก์แชร์การ์ดวันเกิด:",
    modalBtnCopy: "คัดลอก",
    modalBtnPreview: "ดูตัวอย่าง",
    modalBtnCopyShare: "คัดลอกและแชร์",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "ออกแบบเค้กวันเกิดตามใจคุณ",
    basicFrameBadge: "พื้นฐาน · 75 ตัวเลือก",
    basicFrameHeading: "คอลเลกชันพื้นฐาน",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "ชั้นเค้ก (5 รูปทรง × 5 สไตล์ = 25)",
    basicBaseLabel: "เนื้อเค้กและครีม (5 รส × 5 เฉด = 25)",
    basicDecorLabel: "การตกแต่ง (5 แบบ × 5 มุมมอง = 25)",
    specialFrameBadge: "SPECIAL · คริสต์มาส & ตรุษจีน",
    specialFrameHeading: "รุ่นเทศกาลพิเศษ",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "คริสต์มาส (15 แบบ)",
    tabTet: "ตรุษจีน / เต๊ต (15 แบบ)",
    specialTierLabel: "ชั้นเค้ก Special (5)",
    specialBaseLabel: "ครีมเค้ก Special (5)",
    specialDecorLabel: "ตกแต่ง Special (5)",
    summaryBasicTag: "พื้นฐาน",
    summarySpecialXmas: "Special คริสต์มาส",
    summarySpecialTet: "Special เต๊ต",
    crestSpecialXmas: "SPECIAL · CHRISTMAS",
    crestSpecialTet: "SPECIAL · LUNAR NEW YEAR",
    voiceLangLabel: "เสียงอ่านอวยพรหลายภาษา:",
    voiceAutoOption: "อัตโนมัติ (ตามการ์ด / เบราว์เซอร์)",
    voiceReplayBtn: "ฟังคำอวยพร",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "คุณได้รับการ์ดวันเกิดสุดพิเศษ!",
    receiverFromWithSender: "ส่งจาก {from} ถึง {to}",
    receiverFromAnon: "การ์ดวันเกิดพิเศษสำหรับ {to}",
    receiverDefaultRecipient: "คุณ",
    receiverCakePrefix: "พร้อมเค้กที่แนบมา:",
    receiverOpenBtn: "เปิดการ์ดและรับของขวัญ",
    toastCopyManual: "ลิงก์พร้อมแล้ว กรุณาคัดลอกด้วยตนเอง",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "เปิดโหมดประหยัด 60FPS แล้ว",
    ecoModeOff: "เปิดโหมดเอฟเฟกต์เต็มรูปแบบแล้ว",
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
    musicSelectLabel: "演奏乐曲（3 首系统基础 + 5 首 AI Music Studio）：",
    optgroupSystemTracks: "系统基础音乐（3 首）",
    optgroupAiTracks: "AI Music Studio（5 首含 Prompt）",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "显示 AI Music Prompts（5 首）",
    aiPromptsBtnHide: "隐藏 AI Music Prompts（5 首）",
    copyPromptBtn: "复制 Prompt",
    playTrackBtn: "播放此曲",
    stopTrackBtn: "停止播放",
    toastPromptCopied: "已复制 AI Music Prompt！",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "系统基础编曲 — 点击下方任意 AI Music Studio 卡片即可查看完整 AI Music Prompt 并现场播放。",
    toneMoodLabel: "风格与氛围",
    instrumentationLabel: "配器编制",
    promptLabel: "Prompt",
    btnMusicPlay: "播放生日歌",
    btnMusicStop: "停止播放",
    sfxHeading: "派对氛围音效键盘：",
    sfxHorn: "派对号角",
    sfxPop: "气球爆破",
    sfxCheers: "掌声欢呼",
    sfxChimes: "魔法风铃",
    footerFireworks: "燃放盛大烟花！",
    footerText: "匠心制作与生日欢庆同行",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "贺卡背景音乐（8 首旋律）：",
    modalIncludeCake: "将当前定制的生日蛋糕附带到贺卡中",
    modalCakeAttachedPrefix: "已附带蛋糕：",
    modalCakeDetached: "未附带蛋糕（仅发送祝福贺卡）。",
    modalLabelShareLink: "专属贺卡链接：",
    modalBtnCopy: "复制链接",
    modalBtnPreview: "立即预览",
    modalBtnCopyShare: "复制并发送",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "定制生日蛋糕工坊",
    basicFrameBadge: "基础系列 · 75 种组合",
    basicFrameHeading: "基础经典系列",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "蛋糕层型（5 种造型 × 5 种风格 = 25）",
    basicBaseLabel: "奶油与胚底（5 种口味 × 5 种色调 = 25）",
    basicDecorLabel: "艺术装饰（5 款设计 × 5 种工艺 = 25）",
    specialFrameBadge: "SPECIAL · 圣诞与春节",
    specialFrameHeading: "节日限定特别版",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "圣诞限定（15 款）",
    tabTet: "农历新年 · 春节（15 款）",
    specialTierLabel: "Special 层型（5）",
    specialBaseLabel: "Special 奶油（5）",
    specialDecorLabel: "Special 装饰（5）",
    summaryBasicTag: "基础款",
    summarySpecialXmas: "Special 圣诞",
    summarySpecialTet: "Special 春节",
    crestSpecialXmas: "SPECIAL · CHRISTMAS",
    crestSpecialTet: "SPECIAL · LUNAR NEW YEAR",
    voiceLangLabel: "多语种语音祝福：",
    voiceAutoOption: "自动（跟随贺卡 / 浏览器）",
    voiceReplayBtn: "聆听祝福语音",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "你收到了一张专属生日贺卡！",
    receiverFromWithSender: "来自 {from} 专程送给 {to}",
    receiverFromAnon: "专属于 {to} 的特别生日贺卡",
    receiverDefaultRecipient: "你",
    receiverCakePrefix: "附带定制蛋糕：",
    receiverOpenBtn: "打开贺卡并拆开惊喜",
    toastCopyManual: "链接已生成！请手动复制。",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "已开启 Eco 60FPS 省电稳帧",
    ecoModeOff: "已开启高特效渲染模式",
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
    musicSelectLabel: "演奏するメロディ（システム3曲 + AI Music Studio 5曲）:",
    optgroupSystemTracks: "システム基本トラック（3曲）",
    optgroupAiTracks: "AI Music Studio（Prompt付き5曲）",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "AI Music Promptsを表示（5曲）",
    aiPromptsBtnHide: "AI Music Promptsを隠す（5曲）",
    copyPromptBtn: "Promptをコピー",
    playTrackBtn: "再生する",
    stopTrackBtn: "停止",
    toastPromptCopied: "AI Music Promptをコピーしました！",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "システム基本アレンジ — 下のAI Music Studioカードから全5曲のPrompt確認とライブ再生が可能です。",
    toneMoodLabel: "トーン＆ムード",
    instrumentationLabel: "楽器編成",
    promptLabel: "Prompt",
    btnMusicPlay: "誕生日ソングを再生",
    btnMusicStop: "再生を停止",
    sfxHeading: "パーティー効果音キーボード:",
    sfxHorn: "パーティーホーン",
    sfxPop: "風船の破裂音",
    sfxCheers: "拍手と歓声",
    sfxChimes: "魔法のチャイム",
    footerFireworks: "豪華な花火を打ち上げる！",
    footerText: "喜びを込めて制作",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "カードBGM（8メロディ）:",
    modalIncludeCake: "デザインしたバースデーケーキをカードに添付する",
    modalCakeAttachedPrefix: "添付ケーキ:",
    modalCakeDetached: "ケーキ未添付（メッセージカードのみ送信）。",
    modalLabelShareLink: "共有用カードリンク:",
    modalBtnCopy: "コピー",
    modalBtnPreview: "プレビュー",
    modalBtnCopyShare: "コピーして送信",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "カスタムケーキスタジオ",
    basicFrameBadge: "ベーシック · 75種類",
    basicFrameHeading: "ベーシックコレクション",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "ケーキ段（5形状 × 5スタイル = 25）",
    basicBaseLabel: "クリーム＆スポンジ（5風味 × 5色調 = 25）",
    basicDecorLabel: "アート装飾（5種 × 5仕上げ = 25）",
    specialFrameBadge: "SPECIAL · クリスマス＆旧正月",
    specialFrameHeading: "ホリデー特別エディション",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "クリスマス（15種）",
    tabTet: "旧正月・テト（15種）",
    specialTierLabel: "Special 段構成（5）",
    specialBaseLabel: "Special ベース（5）",
    specialDecorLabel: "Special 装飾（5）",
    summaryBasicTag: "ベーシック",
    summarySpecialXmas: "Special クリスマス",
    summarySpecialTet: "Special 旧正月",
    crestSpecialXmas: "SPECIAL · CHRISTMAS",
    crestSpecialTet: "SPECIAL · LUNAR NEW YEAR",
    voiceLangLabel: "多言語ボイスメッセージ:",
    voiceAutoOption: "自動（カード / ブラウザ設定）",
    voiceReplayBtn: "お祝いを聴く",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "特別なバースデーカードが届きました！",
    receiverFromWithSender: "{from} から {to} への贈り物",
    receiverFromAnon: "{to} のための特別なバースデーカード",
    receiverDefaultRecipient: "あなた",
    receiverCakePrefix: "添付されたケーキ:",
    receiverOpenBtn: "カードを開いてギフトを見る",
    toastCopyManual: "リンクの準備ができました。手動でコピーしてください。",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "Eco 60FPS省エネモードを有効にしました",
    ecoModeOff: "高エフェクトモードを有効にしました",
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
    musicSelectLabel: "Melodía a interpretar (3 Sistema + 5 AI Music Studio):",
    optgroupSystemTracks: "Pistas Básicas del Sistema (3)",
    optgroupAiTracks: "AI Music Studio (5 pistas con Prompt)",
    musicTracks: {
      classic: "01 · Classic Music Box & Chimes",
      jazz: "02 · Lively Celebration Ragtime (Jazz)",
      fanfare: "03 · Royal Celebration Fanfare",
      "ai-music-box": "AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)",
      "ai-midnight-jazz": "AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)",
      "ai-royal-fanfare": "AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)",
      "ai-starlight-lofi": "AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)",
      "ai-neon-carnival": "AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)"
    },
    aiPromptsBtnShow: "Mostrar AI Music Prompts (5 pistas)",
    aiPromptsBtnHide: "Ocultar AI Music Prompts (5 pistas)",
    copyPromptBtn: "Copiar Prompt",
    playTrackBtn: "Reproducir",
    stopTrackBtn: "Detener",
    toastPromptCopied: "¡AI Music Prompt copiado!",
    aiPromptBadgePrefix: "AI MUSIC PROMPT",
    systemTrackPromptNote: "Arreglo básico del sistema — selecciona cualquier tarjeta de AI Music Studio abajo para ver los 5 AI Music Prompts y reproducir en vivo.",
    toneMoodLabel: "Tono y Ambiente",
    instrumentationLabel: "Instrumentación",
    promptLabel: "Prompt",
    btnMusicPlay: "Reproducir Canción",
    btnMusicStop: "Detener Música",
    sfxHeading: "Teclado de Efectos de Sonido:",
    sfxHorn: "Corneta de fiesta",
    sfxPop: "Explosión de globo",
    sfxCheers: "Aplausos y vítores",
    sfxChimes: "Campanadas mágicas",
    footerFireworks: "¡Lanzar Gran Espectáculo de Fuegos Artificiales!",
    footerText: "Creado con arquitectura web y alegría de celebración",
    modalKicker: "CARD STUDIO",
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
    modalLabelTrack: "Música de Fondo (8 melodías):",
    modalIncludeCake: "Adjuntar tu pastel personalizado a esta tarjeta",
    modalCakeAttachedPrefix: "Pastel adjunto:",
    modalCakeDetached: "Sin pastel adjunto (solo tarjeta).",
    modalLabelShareLink: "Enlace para Compartir:",
    modalBtnCopy: "Copiar",
    modalBtnPreview: "Vista Previa",
    modalBtnCopyShare: "Copiar y Compartir",
    designerKicker: "CAKE ARCHITECTURE STUDIO",
    designerTitle: "Diseñador de Pastel Personalizado",
    basicFrameBadge: "BÁSICO · 75 OPCIONES",
    basicFrameHeading: "Colección Básica",
    basicFrameCount: "25 + 25 + 25",
    basicTierLabel: "Pisos del pastel (5 formas × 5 estilos = 25)",
    basicBaseLabel: "Crema y bizcocho (5 sabores × 5 tonos = 25)",
    basicDecorLabel: "Decoración artística (5 estilos × 5 acabados = 25)",
    specialFrameBadge: "SPECIAL · NAVIDAD & TẾT",
    specialFrameHeading: "Ediciones Especiales Festivas",
    specialFrameCount: "15 + 15 = 30",
    tabChristmas: "Navidad (15 opciones)",
    tabTet: "Año Nuevo Lunar · Tết (15)",
    specialTierLabel: "Pisos Special (5)",
    specialBaseLabel: "Cremas Special (5)",
    specialDecorLabel: "Decoración Special (5)",
    summaryBasicTag: "Básico",
    summarySpecialXmas: "Special Navidad",
    summarySpecialTet: "Special Tết",
    crestSpecialXmas: "SPECIAL · NAVIDAD",
    crestSpecialTet: "SPECIAL · AÑO NUEVO LUNAR",
    voiceLangLabel: "Saludo de Voz Multilingüe:",
    voiceAutoOption: "Auto (Tarjeta / Navegador)",
    voiceReplayBtn: "Escuchar Saludo",
    receiverKicker: "BIRTHDAY INVITATION ARRIVED",
    receiverTitle: "¡Has recibido una tarjeta de cumpleaños!",
    receiverFromWithSender: "De {from} especialmente para {to}",
    receiverFromAnon: "Una tarjeta especial creada para {to}",
    receiverDefaultRecipient: "ti",
    receiverCakePrefix: "Pastel adjunto:",
    receiverOpenBtn: "Abrir Tarjeta y Regalo",
    toastCopyManual: "¡Enlace listo! Cópialo manualmente.",
    netOnline: "ONLINE",
    netOffline: "OFFLINE READY",
    ecoModeOn: "Modo Eco 60FPS activado",
    ecoModeOff: "Modo de efectos completos activado",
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

  const syncTrackSelectOptions = (selectId, sysGroupId, aiGroupId) => {
    const sel = document.getElementById(selectId);
    const sysGroup = document.getElementById(sysGroupId);
    const aiGroup = document.getElementById(aiGroupId);
    if (sysGroup && t.optgroupSystemTracks) sysGroup.label = t.optgroupSystemTracks;
    if (aiGroup && t.optgroupAiTracks) aiGroup.label = t.optgroupAiTracks;
    if (sel && t.musicTracks) {
      Array.from(sel.options).forEach((opt) => {
        if (t.musicTracks[opt.value]) opt.textContent = t.musicTracks[opt.value];
      });
    }
  };
  syncTrackSelectOptions('track-select', 'optgroup-system-tracks', 'optgroup-ai-tracks');
  syncTrackSelectOptions('custom-track-select', 'modal-optgroup-system-tracks', 'modal-optgroup-ai-tracks');

  const stripPrefix = (str) => String(str || '').replace(/^\d+\s*·\s*/, '');
  if (t.musicTracks) {
    setText('basic-track-label-classic', stripPrefix(t.musicTracks.classic));
    setText('basic-track-label-jazz', stripPrefix(t.musicTracks.jazz));
    setText('basic-track-label-fanfare', stripPrefix(t.musicTracks.fanfare));
  }

  const promptPanel = document.getElementById('ai-prompts-panel');
  setText('ai-prompts-btn-text', promptPanel?.hidden ? t.aiPromptsBtnShow : t.aiPromptsBtnHide);
  setText('copy-ai-prompt-btn', t.copyPromptBtn);
  setText('music-btn-text', state.isMusicPlaying ? t.btnMusicStop : t.btnMusicPlay);

  setText('sfx-board-heading', t.sfxHeading);
  setText('sfx-label-horn', t.sfxHorn);
  setText('sfx-label-pop', t.sfxPop);
  setText('sfx-label-cheers', t.sfxCheers);
  setText('sfx-label-chimes', t.sfxChimes);

  setText('footer-fireworks-btn-label', t.footerFireworks);
  setText('footer-text', t.footerText);

  setText('modal-kicker', t.modalKicker);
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
  setText('label-custom-track', t.modalLabelTrack);
  setText('label-include-cake', t.modalIncludeCake);
  setText('label-share-link', t.modalLabelShareLink);
  setText('copy-btn-text', t.modalBtnCopy);
  setText('preview-btn-text', t.modalBtnPreview);
  setText('copy-share-btn-text', t.modalBtnCopyShare);

  setText('designer-kicker', t.designerKicker);
  setText('designer-title', t.designerTitle);
  setText('basic-frame-badge', t.basicFrameBadge);
  setText('basic-frame-heading', t.basicFrameHeading);
  setText('basic-frame-count', t.basicFrameCount);
  setText('basic-tier-label', t.basicTierLabel);
  setText('basic-base-label', t.basicBaseLabel);
  setText('basic-decor-label', t.basicDecorLabel);
  setText('special-frame-badge', t.specialFrameBadge);
  setText('special-frame-heading', t.specialFrameHeading);
  setText('special-frame-count', t.specialFrameCount);
  setText('tab-special-christmas', t.tabChristmas);
  setText('tab-special-tet', t.tabTet);
  setText('special-tier-label', t.specialTierLabel);
  setText('special-base-label', t.specialBaseLabel);
  setText('special-decor-label', t.specialDecorLabel);

  setText('gift-voice-lang-label', t.voiceLangLabel);
  const voiceAutoOpt = document.querySelector('#gift-voice-lang option[value="auto"]');
  if (voiceAutoOpt && t.voiceAutoOption) voiceAutoOpt.textContent = t.voiceAutoOption;
  setText('replay-voice-label', t.voiceReplayBtn);

  setText('receiver-kicker', t.receiverKicker);
  setText('receiver-overlay-title', t.receiverTitle);
  setText('open-received-card-btn', t.receiverOpenBtn);

  if (typeof state._syncDesignerUi === 'function') state._syncDesignerUi();
  else renderCakeVisuals();
  if (typeof state._renderAiTracksGrid === 'function') state._renderAiTracksGrid();
  if (typeof state._updateActivePromptPanel === 'function') state._updateActivePromptPanel();
  if (typeof state._updateNetworkIndicator === 'function') state._updateNetworkIndicator();

  const receiverOverlay = document.getElementById('receiver-arrival-overlay');
  if (receiverOverlay && !receiverOverlay.hidden) {
    refreshReceiverOverlayText(state.includeCake);
  }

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

const CAKE_PART_I18N = {
  en: {
    'classic-round': 'Classic 2-Tier', 'royal-double': 'Royal Wide', 'triple-tower': 'Triple Tower', 'velvet-heart': 'Velvet Heart', 'minimal-pillar': 'Minimal Pillar',
    'vanilla-cream': 'Vanilla Cream', 'dark-choco': 'Dark Chocolate', 'matcha-zen': 'Matcha Zen', 'berry-velvet': 'Berry Velvet', 'midnight-glaze': 'Midnight Glaze',
    'gold-pearls': 'Gold Pearls', 'macaron-crown': 'Macaron Crown', 'floral-ribbon': 'Floral Ribbon', 'starlight-sprinkles': 'Starlight Sprinkles', 'artisan-berries': 'Artisan Berries',
    v1: 'S1 · Original', v2: 'S2 · Soft Pastel', v3: 'S3 · Metallic', v4: 'S4 · Bold Rich', v5: 'S5 · Royal Gold',
    'xmas-pine-tier': '3-Tier Pine Tree', 'xmas-log-tier': 'Bûche Yule Log', 'xmas-igloo-tier': 'Arctic Igloo', 'xmas-sleigh-tier': 'Reindeer Sleigh', 'xmas-northpole-tier': 'North Pole Tower',
    'xmas-snow-velvet': 'Snow White Velvet', 'xmas-crimson-glaze': 'Santa Crimson', 'xmas-emerald-frost': 'Forest Pine Frost', 'xmas-gingerbread': 'Spiced Gingerbread', 'xmas-frost-gold': 'Frosted Gold',
    'xmas-holly-berries': 'Holly & Berries', 'xmas-snowflakes': 'Ice Snowflakes', 'xmas-candy-canes': 'Peppermint Canes', 'xmas-star-topper': 'North Star Topper', 'xmas-bells-ribbon': 'Festive Gold Bells',
    'tet-pagoda-tier': '3-Tier Pagoda', 'tet-lantern-tier': 'Hoi An Lantern', 'tet-chung-square': 'Square Chung Cake', 'tet-lotus-tier': 'Golden Lotus', 'tet-imperial-tier': '3-Tier Imperial',
    'tet-vermilion-silk': 'Lucky Vermilion Silk', 'tet-apricot-gold': 'Apricot Gold', 'tet-peach-blossom': 'Peach Blossom Pink', 'tet-jade-porcelain': 'Jade Porcelain', 'tet-lacquer-red': 'Gold-Inlaid Lacquer',
    'tet-mai-blossom': 'Yellow Mai Blossoms', 'tet-dao-blossom': 'Pink Peach Blossoms', 'tet-lucky-coins': 'Prosperity Coins', 'tet-red-envelopes': 'Lucky Red Envelopes', 'tet-calligraphy-seal': 'Blessing Seal (福)'
  },
  th: {
    'classic-round': '2 ชั้นคลาสสิก', 'royal-double': 'ฐานกว้างรอยัล', 'triple-tower': 'หอคอย 3 ชั้น', 'velvet-heart': 'ทรงหัวใจกำมะหยี่', 'minimal-pillar': 'ทรงสูงมินิมอล',
    'vanilla-cream': 'ครีมวานิลลา', 'dark-choco': 'ดาร์กช็อกโกแลต', 'matcha-zen': 'มัทฉะชาเขียว', 'berry-velvet': 'เบอร์รีเวลเวท', 'midnight-glaze': 'กลาเซ่ราตรี',
    'gold-pearls': 'ไข่มุกทอง', 'macaron-crown': 'มงกุฎมาการอง', 'floral-ribbon': 'ดอกไม้และริบบิ้น', 'starlight-sprinkles': 'เกล็ดแสงดาว', 'artisan-berries': 'ผลไม้เบอร์รี',
    v1: 'S1 · ดั้งเดิม', v2: 'S2 · พาสเทล', v3: 'S3 · เมทัลลิก', v4: 'S4 · เข้มข้น', v5: 'S5 · จักรพรรดิ',
    'xmas-pine-tier': 'ต้นสน 3 ชั้น', 'xmas-log-tier': 'ขอนไม้คริสต์มาส', 'xmas-igloo-tier': 'กระท่อมน้ำแข็ง', 'xmas-sleigh-tier': 'เลื่อนกวางเรนเดียร์', 'xmas-northpole-tier': 'หอคอยขั้วโลก',
    'xmas-snow-velvet': 'ครีมหิมะขาว', 'xmas-crimson-glaze': 'แดงซานต้า', 'xmas-emerald-frost': 'เขียวสนป่า', 'xmas-gingerbread': 'ขนมปังขิง', 'xmas-frost-gold': 'ทองน้ำแข็ง',
    'xmas-holly-berries': 'ใบฮอลลี่', 'xmas-snowflakes': 'เกล็ดหิมะ', 'xmas-candy-canes': 'ลูกกวาดเปปเปอร์มินต์', 'xmas-star-topper': 'ดาวประดับยอด', 'xmas-bells-ribbon': 'ระฆังทอง',
    'tet-pagoda-tier': 'เจดีย์ 3 ชั้น', 'tet-lantern-tier': 'โคมไฟฮอยอัน', 'tet-chung-square': 'เค้กข้าวทรงจัตุรัส', 'tet-lotus-tier': 'บัวทองคำ', 'tet-imperial-tier': 'วังหลวง 3 ชั้น',
    'tet-vermilion-silk': 'แดงชาดมงคล', 'tet-apricot-gold': 'ทองดอกเหมย', 'tet-peach-blossom': 'ชมพูดอกท้อ', 'tet-jade-porcelain': 'หยกเขียว', 'tet-lacquer-red': 'ลงรักปิดทอง',
    'tet-mai-blossom': 'ดอกเหมยทอง', 'tet-dao-blossom': 'ดอกท้อชมพู', 'tet-lucky-coins': 'เหรียญมงคล', 'tet-red-envelopes': 'อั่งเปาแดง', 'tet-calligraphy-seal': 'ตราประทับมงคล (福)'
  },
  zh: {
    'classic-round': '经典双层', 'royal-double': '皇室宽底座', 'triple-tower': '三层高塔', 'velvet-heart': '丝绒爱心', 'minimal-pillar': '极简高柱',
    'vanilla-cream': '香草奶油', 'dark-choco': '黑巧克力', 'matcha-zen': '禅意抹茶', 'berry-velvet': '红丝绒浆果', 'midnight-glaze': '星空镜面',
    'gold-pearls': '金箔珍珠', 'macaron-crown': '马卡龙皇冠', 'floral-ribbon': '繁花丝带', 'starlight-sprinkles': '星光糖珠', 'artisan-berries': '鲜果浆果',
    v1: 'S1 · 原版', v2: 'S2 · 柔粉粉彩', v3: 'S3 · 鎏金质感', v4: 'S4 · 浓郁深色', v5: 'S5 · 皇家尊享',
    'xmas-pine-tier': '三层圣诞树', 'xmas-log-tier': '树干木柴蛋糕', 'xmas-igloo-tier': '极地雪屋', 'xmas-sleigh-tier': '驯鹿雪橇', 'xmas-northpole-tier': '北极光塔',
    'xmas-snow-velvet': '初雪白丝绒', 'xmas-crimson-glaze': '圣诞红丝绒', 'xmas-emerald-frost': '森系松霜', 'xmas-gingerbread': '肉桂姜饼', 'xmas-frost-gold': '冰霜鎏金',
    'xmas-holly-berries': '冬青浆果', 'xmas-snowflakes': '冰晶雪花', 'xmas-candy-canes': '薄荷拐杖糖', 'xmas-star-topper': '伯利恒之星', 'xmas-bells-ribbon': '节日金铃',
    'tet-pagoda-tier': '三层宝塔', 'tet-lantern-tier': '会安灯笼', 'tet-chung-square': '方正粽糕', 'tet-lotus-tier': '金莲宝座', 'tet-imperial-tier': '三层宫廷御糕',
    'tet-vermilion-silk': '锦绣朱红', 'tet-apricot-gold': '金梅富贵', 'tet-peach-blossom': '桃花粉黛', 'tet-jade-porcelain': '翡翠青瓷', 'tet-lacquer-red': '描金大漆',
    'tet-mai-blossom': '金梅迎春', 'tet-dao-blossom': '灼灼桃花', 'tet-lucky-coins': '招财金币', 'tet-red-envelopes': '喜庆红包', 'tet-calligraphy-seal': '福字印章 (福)'
  },
  ja: {
    'classic-round': 'クラシック2段', 'royal-double': 'ロイヤルワイド', 'triple-tower': '3段タワー', 'velvet-heart': 'ベルベットハート', 'minimal-pillar': 'ミニマルピラー',
    'vanilla-cream': 'バニラクリーム', 'dark-choco': 'ダークチョコ', 'matcha-zen': '抹茶ゼン', 'berry-velvet': 'ベリーベルベット', 'midnight-glaze': 'ミッドナイト',
    'gold-pearls': 'ゴールドパール', 'macaron-crown': 'マカロン王冠', 'floral-ribbon': 'フラワーリボン', 'starlight-sprinkles': '星屑スプリンクル', 'artisan-berries': 'ベリー盛り合わせ',
    v1: 'S1 · オリジナル', v2: 'S2 · パステル', v3: 'S3 · メタリック', v4: 'S4 · ボールド', v5: 'S5 · ロイヤル',
    'xmas-pine-tier': '3段もみの木', 'xmas-log-tier': 'ブッシュドノエル', 'xmas-igloo-tier': '氷のイグルー', 'xmas-sleigh-tier': 'トナカイのソリ', 'xmas-northpole-tier': '北極タワー',
    'xmas-snow-velvet': 'スノーホワイト', 'xmas-crimson-glaze': 'サンタレッド', 'xmas-emerald-frost': 'フォレストグリーン', 'xmas-gingerbread': 'ジンジャーブレッド', 'xmas-frost-gold': 'フロストゴールド',
    'xmas-holly-berries': 'ヒイラギの実', 'xmas-snowflakes': '雪の結晶', 'xmas-candy-canes': 'キャンディケイン', 'xmas-star-topper': 'クリスマスの星', 'xmas-bells-ribbon': '黄金のベル',
    'tet-pagoda-tier': '3段パゴダ', 'tet-lantern-tier': 'ホイアンランタン', 'tet-chung-square': '四角バインチュン', 'tet-lotus-tier': '黄金の蓮台', 'tet-imperial-tier': '3段宮廷ケーキ',
    'tet-vermilion-silk': '開運朱色シルク', 'tet-apricot-gold': '梅花ゴールド', 'tet-peach-blossom': '桃の花ピンク', 'tet-jade-porcelain': '翡翠青磁', 'tet-lacquer-red': '金箔漆塗り',
    'tet-mai-blossom': '黄梅の花', 'tet-dao-blossom': '桃の花枝', 'tet-lucky-coins': '幸運の古銭', 'tet-red-envelopes': '赤いお年玉袋', 'tet-calligraphy-seal': '福の印章 (福)'
  },
  es: {
    'classic-round': 'Clásico 2 Pisos', 'royal-double': 'Base Real Ancha', 'triple-tower': 'Torre de 3 Pisos', 'velvet-heart': 'Corazón Terciopelo', 'minimal-pillar': 'Pilar Minimalista',
    'vanilla-cream': 'Crema Vainilla', 'dark-choco': 'Chocolate Oscuro', 'matcha-zen': 'Matcha Zen', 'berry-velvet': 'Frutos Rojos', 'midnight-glaze': 'Glaseado Nocturno',
    'gold-pearls': 'Perlas Doradas', 'macaron-crown': 'Corona Macaron', 'floral-ribbon': 'Lazo Floral', 'starlight-sprinkles': 'Chispas Estelares', 'artisan-berries': 'Bayas Artesanales',
    v1: 'S1 · Original', v2: 'S2 · Pastel Suave', v3: 'S3 · Metálico', v4: 'S4 · Intenso', v5: 'S5 · Real Dorado',
    'xmas-pine-tier': 'Pino 3 Niveles', 'xmas-log-tier': 'Tronco Navideño', 'xmas-igloo-tier': 'Iglú Ártico', 'xmas-sleigh-tier': 'Trineo de Renos', 'xmas-northpole-tier': 'Torre Polo Norte',
    'xmas-snow-velvet': 'Terciopelo Nieve', 'xmas-crimson-glaze': 'Rojo Santa', 'xmas-emerald-frost': 'Pino Esmeralda', 'xmas-gingerbread': 'Pan de Jengibre', 'xmas-frost-gold': 'Oro Escarchado',
    'xmas-holly-berries': 'Muérdago y Bayas', 'xmas-snowflakes': 'Copos de Nieve', 'xmas-candy-canes': 'Bastones Menta', 'xmas-star-topper': 'Estrella Polar', 'xmas-bells-ribbon': 'Campanas Doradas',
    'tet-pagoda-tier': 'Pagoda 3 Pisos', 'tet-lantern-tier': 'Farol Hoi An', 'tet-chung-square': 'Cuadrado Chung', 'tet-lotus-tier': 'Loto Dorado', 'tet-imperial-tier': 'Imperial 3 Pisos',
    'tet-vermilion-silk': 'Seda Bermellón', 'tet-apricot-gold': 'Oro Albaricoque', 'tet-peach-blossom': 'Flor de Durazno', 'tet-jade-porcelain': 'Porcelana Jade', 'tet-lacquer-red': 'Laca con Oro',
    'tet-mai-blossom': 'Flor Mai Dorada', 'tet-dao-blossom': 'Flor de Durazno', 'tet-lucky-coins': 'Monedas de Suerte', 'tet-red-envelopes': 'Sobres Rojos', 'tet-calligraphy-seal': 'Sello Bendición (福)'
  }
};

function getCakePartLabel(id, fallback) {
  const map = CAKE_PART_I18N[state.currentLang];
  return (map && map[id]) || fallback || id;
}

function mixHex(hexA, hexB, t) {
  const parse = (h) => {
    const clean = String(h || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
    const num = parseInt(full || '000000', 16);
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const b = Math.round(b1 + (b2 - b1) * t);
  return `#${[r, g, b].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('')}`;
}

function computeVariantPalette(baseColors, baseVariant) {
  const [c0, c1, c2, c3] = baseColors;
  switch (baseVariant) {
    case 'v2':
      return [mixHex(c0, '#fff6fa', 0.38), mixHex(c1, '#fff6fa', 0.34), mixHex(c2, '#fff6fa', 0.3), mixHex(c3, '#fff6fa', 0.26)];
    case 'v3':
      return [mixHex(c0, '#f3dc9c', 0.32), mixHex(c1, '#e8c474', 0.26), mixHex(c2, '#c89b45', 0.24), mixHex(c3, '#6f4e1a', 0.22)];
    case 'v4':
      return [mixHex(c0, '#12090f', 0.18), mixHex(c1, '#12090f', 0.24), mixHex(c2, '#12090f', 0.26), mixHex(c3, '#0b0509', 0.3)];
    case 'v5':
      return [mixHex(c0, '#f6e4b8', 0.28), mixHex(c1, '#3b1954', 0.22), mixHex(c2, '#2b123f', 0.28), mixHex(c3, '#170824', 0.34)];
    default:
      return [c0, c1, c2, c3];
  }
}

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
  const t = translations[state.currentLang] || translations.vi;
  if (cfg.mode === 'special') {
    const theme = cfg.specialTheme === 'tet' ? 'tet' : 'christmas';
    const spec = CAKE_CATALOG.special[theme];
    const tObj = spec.tiers.find(x => x.id === cfg.tier);
    const bObj = spec.bases.find(x => x.id === cfg.base);
    const dObj = spec.decors.find(x => x.id === cfg.decor);
    const tLbl = getCakePartLabel(cfg.tier, tObj?.label);
    const bLbl = getCakePartLabel(cfg.base, bObj?.label);
    const dLbl = getCakePartLabel(cfg.decor, dObj?.label);
    const tag = theme === 'tet' ? (t.summarySpecialTet || 'Special Tết') : (t.summarySpecialXmas || 'Special Giáng Sinh');
    return `${tag} · ${tLbl} · ${bLbl} · ${dLbl}`;
  }
  const b = CAKE_CATALOG.basic;
  const tObj = b.tiers.find(x => x.id === cfg.tier);
  const bObj = b.bases.find(x => x.id === cfg.base);
  const dObj = b.decors.find(x => x.id === cfg.decor);
  const tLbl = getCakePartLabel(cfg.tier, tObj?.label);
  const bLbl = getCakePartLabel(cfg.base, bObj?.label);
  const dLbl = getCakePartLabel(cfg.decor, dObj?.label);
  const tv = cfg.variants?.tier || state.cakeConfig.tierVariant || 'v1';
  const bv = cfg.variants?.base || state.cakeConfig.baseVariant || 'v1';
  const dv = cfg.variants?.decor || state.cakeConfig.decorVariant || 'v1';
  return `${t.summaryBasicTag || 'Cơ bản'} (${tv}/${bv}/${dv}) · ${tLbl} · ${bLbl} · ${dLbl}`;
}

function renderCakeVisuals() {
  const cakeEl = document.getElementById('celebration-cake');
  const summaryEl = document.getElementById('cake-active-summary');
  const modalSummary = document.getElementById('modal-cake-summary');
  const crestEl = document.getElementById('cake-special-crest');
  const decorsWrap = cakeEl?.querySelector('.cake-decorations');
  if (!cakeEl) return;

  const t = translations[state.currentLang] || translations.vi;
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
      crestEl.textContent = norm.specialTheme === 'tet'
        ? (t.crestSpecialTet || 'SPECIAL · TẾT NGUYÊN ĐÁN')
        : (t.crestSpecialXmas || 'SPECIAL · GIÁNG SINH');
    }
  } else {
    const b = CAKE_CATALOG.basic;
    tierMeta = b.tiers.find(x => x.id === norm.tier) || b.tiers[0];
    baseMeta = b.bases.find(x => x.id === norm.base) || b.bases[0];
    decorMeta = b.decors.find(x => x.id === norm.decor) || b.decors[0];
    if (crestEl) crestEl.hidden = true;
  }

  const tv = norm.mode === 'basic' ? (norm.variants?.tier || 'v1') : 'v1';
  const bv = norm.mode === 'basic' ? (norm.variants?.base || 'v1') : 'v1';
  const dv = norm.mode === 'basic' ? (norm.variants?.decor || 'v1') : 'v1';

  cakeEl.setAttribute('data-cake-mode', norm.mode);
  cakeEl.setAttribute('data-special-theme', norm.specialTheme || 'none');
  cakeEl.setAttribute('data-tier', norm.tier);
  cakeEl.setAttribute('data-base', norm.base);
  cakeEl.setAttribute('data-decor', norm.decor);
  cakeEl.setAttribute('data-tiers', String(tierMeta.layers || 2));
  cakeEl.setAttribute('data-tier-variant', tv);
  cakeEl.setAttribute('data-base-variant', bv);
  cakeEl.setAttribute('data-decor-variant', dv);

  const paletteColors = norm.mode === 'basic'
    ? computeVariantPalette(baseMeta.colors, bv)
    : baseMeta.colors;

  cakeEl.style.setProperty('--cake-top-start', paletteColors[0]);
  cakeEl.style.setProperty('--cake-top-end', paletteColors[1]);
  cakeEl.style.setProperty('--cake-bot-start', paletteColors[1]);
  cakeEl.style.setProperty('--cake-bot-mid', paletteColors[2]);
  cakeEl.style.setProperty('--cake-bot-end', paletteColors[3]);

  if (bv === 'v3' || bv === 'v5') {
    cakeEl.style.setProperty('--cake-plate-start', '#f5df9d');
    cakeEl.style.setProperty('--cake-plate-end', '#b88a36');
  } else {
    cakeEl.style.setProperty('--cake-plate-start', '#e5be78');
    cakeEl.style.setProperty('--cake-plate-end', '#9a7031');
  }

  let accentColor = decorMeta.accent || '#d4a85e';
  if (norm.mode === 'basic') {
    if (dv === 'v2') accentColor = mixHex(accentColor, '#ffffff', 0.35);
    else if (dv === 'v3') accentColor = mixHex(accentColor, '#f1cf88', 0.55);
    else if (dv === 'v4') accentColor = mixHex(accentColor, '#df5d86', 0.28);
    else if (dv === 'v5') accentColor = '#d4a85e';
  }
  cakeEl.style.setProperty('--cake-accent', accentColor);

  if (decorsWrap) {
    decorsWrap.replaceChildren();
    const emblemCount = (norm.mode === 'basic' && dv === 'v2') ? 7 : 5;
    for (let i = 0; i < emblemCount; i++) {
      const em = document.createElement('span');
      em.className = 'cake-decor-emblem';
      if (norm.mode === 'basic' && dv === 'v5' && i === 2) {
        em.classList.add('is-center-crest');
      }
      em.textContent = decorMeta.symbol;
      em.style.color = accentColor;
      decorsWrap.appendChild(em);
    }
  }

  const label = describeCakeSummary(norm);
  if (summaryEl) summaryEl.textContent = label;
  if (modalSummary) {
    modalSummary.textContent = state.includeCake
      ? `${t.modalCakeAttachedPrefix || 'Đang đính kèm:'} ${label}`
      : (t.modalCakeDetached || 'Chưa đính kèm bánh kem (chỉ gửi thiệp).');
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
          btn.textContent = getCakePartLabel(item.id, item.label);
          btn.addEventListener('click', () => {
            state.lastCardId = null;
            state.cakeConfig.mode = 'basic';
            state.cakeConfig[stateKey] = item.id;
            syncDesignerUi();
            updateGeneratedLink();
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
          vBtn.textContent = getCakePartLabel(v.id, v.label);
          vBtn.addEventListener('click', () => {
            state.lastCardId = null;
            state.cakeConfig.mode = 'basic';
            state.cakeConfig[varKey] = v.id;
            syncDesignerUi();
            updateGeneratedLink();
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
        btn.textContent = getCakePartLabel(item.id, item.label);
        btn.addEventListener('click', () => {
          state.lastCardId = null;
          state.cakeConfig.mode = 'special';
          state.cakeConfig.specialTheme = theme;
          state.cakeConfig[stateKey] = item.id;
          if (!spec.tiers.some(x => x.id === state.cakeConfig.tier)) state.cakeConfig.tier = spec.tiers[0].id;
          if (!spec.bases.some(x => x.id === state.cakeConfig.base)) state.cakeConfig.base = spec.bases[0].id;
          if (!spec.decors.some(x => x.id === state.cakeConfig.decor)) state.cakeConfig.decor = spec.decors[0].id;
          syncDesignerUi();
          updateGeneratedLink();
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
      state.lastCardId = null;
      const theme = tab.dataset.specialTheme === 'tet' ? 'tet' : 'christmas';
      const spec = CAKE_CATALOG.special[theme];
      state.cakeConfig.mode = 'special';
      state.cakeConfig.specialTheme = theme;
      state.cakeConfig.tier = spec.tiers[0].id;
      state.cakeConfig.base = spec.bases[0].id;
      state.cakeConfig.decor = spec.decors[0].id;
      syncDesignerUi();
      updateGeneratedLink();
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
  duckMusicForSpeech();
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

function normalizeVariantToken(rawVal) {
  if (typeof rawVal === 'number' && Number.isInteger(rawVal)) {
    if (rawVal <= 0) return 'v1';
    if (rawVal <= 5) return `v${rawVal}`;
    return `v${((rawVal - 1) % 5) + 1}`;
  }
  const s = String(rawVal || '').trim().toLowerCase();
  if (!s) return 'v1';
  if (/^v[1-5]$/.test(s)) return s;
  if (/^s[1-5]$/.test(s)) return `v${s[1]}`;
  if (/^[0-9]+$/.test(s)) {
    const n = parseInt(s, 10);
    if (n <= 0) return 'v1';
    return n <= 5 ? `v${n}` : `v${((n - 1) % 5) + 1}`;
  }
  const aliases = {
    original: 'v1', default: 'v1', classic: 'v1',
    pastel: 'v2', soft: 'v2',
    metallic: 'v3', gold: 'v3', shimmer: 'v3',
    bold: 'v4', rich: 'v4', deep: 'v4',
    royal: 'v5', crown: 'v5', luxury: 'v5'
  };
  return aliases[s] || 'v1';
}

function applyCakeConfigObject(rawCake) {
  if (!rawCake || typeof rawCake !== 'object') return;
  state.cakeConfig.mode = rawCake.mode === 'special' ? 'special' : 'basic';
  if (state.cakeConfig.mode === 'special') {
    const theme = rawCake.specialTheme === 'tet' ? 'tet' : 'christmas';
    const spec = CAKE_CATALOG.special[theme];
    state.cakeConfig.specialTheme = theme;
    state.cakeConfig.tier = spec.tiers.some(x => x.id === rawCake.tier) ? rawCake.tier : spec.tiers[0].id;
    state.cakeConfig.base = spec.bases.some(x => x.id === rawCake.base) ? rawCake.base : spec.bases[0].id;
    state.cakeConfig.decor = spec.decors.some(x => x.id === rawCake.decor) ? rawCake.decor : spec.decors[0].id;
    state.cakeConfig.tierVariant = 'v1';
    state.cakeConfig.baseVariant = 'v1';
    state.cakeConfig.decorVariant = 'v1';
  } else {
    const b = CAKE_CATALOG.basic;
    state.cakeConfig.tier = b.tiers.some(x => x.id === rawCake.tier) ? rawCake.tier : b.tiers[0].id;
    state.cakeConfig.base = b.bases.some(x => x.id === rawCake.base) ? rawCake.base : b.bases[0].id;
    state.cakeConfig.decor = b.decors.some(x => x.id === rawCake.decor) ? rawCake.decor : b.decors[0].id;
    const rawVars = (rawCake.variants && typeof rawCake.variants === 'object') ? rawCake.variants : {};
    state.cakeConfig.tierVariant = normalizeVariantToken(rawVars.tier !== undefined ? rawVars.tier : rawCake.tierVariant);
    state.cakeConfig.baseVariant = normalizeVariantToken(rawVars.base !== undefined ? rawVars.base : rawCake.baseVariant);
    state.cakeConfig.decorVariant = normalizeVariantToken(rawVars.decor !== undefined ? rawVars.decor : rawCake.decorVariant);
  }
  state.includeCake = true;
  if (typeof state._syncDesignerUi === 'function') state._syncDesignerUi();
  else renderCakeVisuals();
}

function refreshReceiverOverlayText(hasAttachedCake) {
  const fromEl = document.getElementById('receiver-overlay-from');
  const cakeEl = document.getElementById('receiver-overlay-cake');
  const t = translations[state.currentLang] || translations.vi;
  const who = state.recipientName || t.receiverDefaultRecipient || 'bạn';
  if (fromEl) {
    fromEl.textContent = state.senderName
      ? (t.receiverFromWithSender || 'Gửi từ {from} dành riêng cho {to}').replace('{from}', state.senderName).replace('{to}', who)
      : (t.receiverFromAnon || 'Một tấm thiệp đặc biệt dành tặng {to}').replace('{to}', who);
  }
  if (cakeEl) {
    if (hasAttachedCake) {
      cakeEl.hidden = false;
      cakeEl.textContent = `${t.receiverCakePrefix || 'Kèm bánh kem:'} ${describeCakeSummary(getNormalizedCakePayload())}`;
    } else {
      cakeEl.hidden = true;
    }
  }
}

function showReceiverArrivalExperience(hasAttachedCake) {
  const overlay = document.getElementById('receiver-arrival-overlay');
  const openBtn = document.getElementById('open-received-card-btn');
  if (!overlay) return;

  refreshReceiverOverlayText(hasAttachedCake);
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
            if (card.trackId) {
              state.currentTrack = normalizeTrackId(card.trackId);
            }
            if (card.includeCake !== false && card.cakeConfig) {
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
      if (track) state.currentTrack = normalizeTrackId(track);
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
    const incToggle = document.getElementById('include-cake-toggle');
    if (incToggle) incToggle.checked = Boolean(state.includeCake);

    selectTrack(state.currentTrack, { autoPlay: false, invalidateCard: false });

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
  const rawRecipient = (document.getElementById('custom-recipient-name')?.value || '').trim();
  const recipient = (rawRecipient || state.recipientName || 'Friend').slice(0, 40);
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
    trackId: normalizeTrackId(state.currentTrack),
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

function applyPersonalization({ closeModal = true } = {}) {
  const recipient = document.getElementById('custom-recipient-name')?.value.trim() || '';
  const ageVal = parseInt(document.getElementById('custom-age')?.value, 10);
  const sender = document.getElementById('custom-sender-name')?.value.trim() || '';
  const msg = document.getElementById('custom-wish-message')?.value.trim() || '';
  const includeCakeEl = document.getElementById('include-cake-toggle');
  if (includeCakeEl) state.includeCake = includeCakeEl.checked;
  const customTrackEl = document.getElementById('custom-track-select');
  if (customTrackEl && customTrackEl.value) {
    selectTrack(customTrackEl.value, { autoPlay: false, invalidateCard: false });
  }

  state.recipientName = recipient.slice(0, 40);
  state.age = (!isNaN(ageVal) && ageVal > 0 && ageVal <= 120) ? ageVal : null;
  state.senderName = sender.slice(0, 40);
  state.customMessage = msg.slice(0, 500);

  updateLanguage(state.currentLang);
  updateGeneratedLink();
  renderCakeVisuals();

  if (closeModal) {
    const modal = document.getElementById('personalizer-modal');
    if (modal && typeof modal.close === 'function' && modal.open) modal.close();
  }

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
// 9. Multi-Voice Web Audio Synthesizer (3 Basic + 5 AI Music Studio) & SFX
// ============================================================================
let audioCtx = null;
let musicMasterGain = null;
let musicAnalyser = null;
let musicFreqData = null;
let musicVisRaf = 0;
let currentAudioNodes = [];
let currentPlayBus = null;
let musicStopTimeout = null;
let cachedNoiseBuffer = null;
let duckRestoreTimeout = null;

const TRACK_CATALOG = [
  { id: 'classic', group: 'system', code: 'SYS 01', title: '01 · Classic Music Box & Chimes' },
  { id: 'jazz', group: 'system', code: 'SYS 02', title: '02 · Lively Celebration Ragtime (Jazz)' },
  { id: 'fanfare', group: 'system', code: 'SYS 03', title: '03 · Royal Celebration Fanfare' },
  { id: 'ai-music-box', group: 'ai', code: 'AI 01', title: 'AI 01 · Warm Music Box (C Major · 92 BPM · 3/4)' },
  { id: 'ai-midnight-jazz', group: 'ai', code: 'AI 02', title: 'AI 02 · Velvet Midnight Jazz Swing (F Major · 126 BPM · 4/4)' },
  { id: 'ai-royal-fanfare', group: 'ai', code: 'AI 03', title: 'AI 03 · Golden Royal Brass Fanfare (G Major · 116 BPM · 4/4)' },
  { id: 'ai-starlight-lofi', group: 'ai', code: 'AI 04', title: 'AI 04 · Starlight Dream Lofi Synth (D Major · 78 BPM · 4/4)' },
  { id: 'ai-neon-carnival', group: 'ai', code: 'AI 05', title: 'AI 05 · Neon Carnival Festival Pop (A Major · 132 BPM · 4/4)' }
];

const TRACK_ALIASES = {
  lofi: 'ai-starlight-lofi',
  carnival: 'ai-neon-carnival'
};

const AI_MUSIC_PROMPTS = {
  'ai-music-box': {
    id: 'ai-music-box',
    trackNumber: 'AI 01',
    title: 'Warm Music Box',
    key: 'C Major',
    bpm: 92,
    meter: '3/4 Waltz',
    keyBpmMeter: 'C Major · 92 BPM · 3/4 Waltz',
    toneMood: 'Tender, intimate, nostalgic childhood glow (C Major · 92 BPM · 3/4 Waltz)',
    instrumentation: 'Celesta music box, brushed grand piano arpeggios, warm tubular bells, soft vinyl ambience',
    prompt: 'Delicate acoustic music box and felted upright piano in C major at 92 BPM, gentle 3/4 waltz rhythm, sparkling crystal bell harmonics, warm analog tape saturation, nostalgic and deeply affectionate birthday lullaby atmosphere, clean studio master, no percussion clutter.'
  },
  'ai-midnight-jazz': {
    id: 'ai-midnight-jazz',
    trackNumber: 'AI 02',
    title: 'Velvet Midnight Jazz Swing',
    key: 'F Major',
    bpm: 126,
    meter: '4/4 Swing',
    keyBpmMeter: 'F Major · 126 BPM · 4/4 Swing',
    toneMood: 'Playful, sophisticated cocktail lounge, warm groove (F Major · 126 BPM · 4/4 Swing)',
    instrumentation: 'Walking double bass, Rhodes electric piano, muted brass swells, brushed snare & ride cymbal',
    prompt: 'Upbeat midnight jazz swing in F major at 126 BPM, walking upright bassline, soulful Fender Rhodes chord voicings, brushed jazz drums on ride cymbal, playful brass accents celebrating a birthday in an intimate candlelit club, crisp warm mastering.'
  },
  'ai-royal-fanfare': {
    id: 'ai-royal-fanfare',
    trackNumber: 'AI 03',
    title: 'Golden Royal Brass Fanfare',
    key: 'G Major',
    bpm: 116,
    meter: '4/4 March',
    keyBpmMeter: 'G Major · 116 BPM · 4/4 March',
    toneMood: 'Regal, ceremonial, grand milestone toast (G Major · 116 BPM · 4/4 March)',
    instrumentation: 'French horns, bright trumpets, timpani rolls, string section pizzicato & legato, crash cymbals',
    prompt: 'Majestic orchestral birthday fanfare in G major at 116 BPM, noble French horns and crisp trumpet melody, sweeping string section harmonies, resonant timpani swells and golden chime flourishes, celebratory royal ceremony grandeur.'
  },
  'ai-starlight-lofi': {
    id: 'ai-starlight-lofi',
    trackNumber: 'AI 04',
    title: 'Starlight Dream Lofi Synth',
    key: 'D Major',
    bpm: 78,
    meter: '4/4 Chill',
    keyBpmMeter: 'D Major · 78 BPM · 4/4 Chill',
    toneMood: 'Cozy, dreamy, midnight rooftop calm (D Major · 78 BPM · 4/4 Chill)',
    instrumentation: 'Detuned warm Juno pads, Rhodes seventh chords, muted lofi pluck melody, soft sub-bass',
    prompt: 'Dreamy chillwave lofi birthday beat in D major at 78 BPM, lush analog Juno-106 pads, warm Rhodes seventh chords, gentle glass marimba topline, soft low-passed sub bass, serene stargazing rooftop mood.'
  },
  'ai-neon-carnival': {
    id: 'ai-neon-carnival',
    trackNumber: 'AI 05',
    title: 'Neon Carnival Festival Pop',
    key: 'A Major',
    bpm: 132,
    meter: '4/4 Synth-Pop',
    keyBpmMeter: 'A Major · 132 BPM · 4/4 Synth-Pop',
    toneMood: 'High-energy, radiant, dance-floor confetti explosion (A Major · 132 BPM · 4/4 Synth-Pop)',
    instrumentation: 'Bright synth brass stabs, bouncy octave bassline, crisp arpeggiated glockenspiel, euphoric festival drops',
    prompt: 'Euphoric birthday festival synth-pop in A major at 132 BPM, punchy octave synth bass, glittering arpeggiated chimes, bright stacked saw leads, joyful carnival celebration energy with crisp modern stereo width.'
  }
};

// Note frequency helpers
const N = {
  F2: 87.31, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, Cs3: 138.59, D3: 146.83, E3: 164.81, F3: 174.61, Fs3: 185.0, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, Cs4: 277.18, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Gs4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, Cs5: 554.37, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0
};

const MELODIES = {
  classic: {
    bpm: 100,
    loop: 2,
    leadVoice: 'celesta',
    chordVoice: 'piano',
    bassVoice: 'warm',
    percussion: 'none',
    events: [
      { t: 0.0, d: 0.5, m: N.G4, b: N.C3, ch: [N.C4, N.E4, N.G4] },
      { t: 0.5, d: 0.5, m: N.G4 },
      { t: 1.0, d: 1.0, m: N.A4, b: N.G3 },
      { t: 2.0, d: 1.0, m: N.G4, b: N.C3 },
      { t: 3.0, d: 1.0, m: N.C5, b: N.G3, ch: [N.G3, N.B3, N.D4, N.F4] },
      { t: 4.0, d: 2.0, m: N.B4, b: N.G3 },
      { t: 6.0, d: 0.5, m: N.G4, b: N.G3, ch: [N.G3, N.B3, N.D4] },
      { t: 6.5, d: 0.5, m: N.G4 },
      { t: 7.0, d: 1.0, m: N.A4, b: N.D3 },
      { t: 8.0, d: 1.0, m: N.G4, b: N.G3 },
      { t: 9.0, d: 1.0, m: N.D5, b: N.C3, ch: [N.C4, N.E4, N.G4] },
      { t: 10.0, d: 2.0, m: N.C5, b: N.C3 }
    ],
    totalBeats: 12
  },
  jazz: {
    bpm: 136,
    loop: 2,
    leadVoice: 'ragtime',
    chordVoice: 'rhodes',
    bassVoice: 'stride',
    percussion: 'lightSwing',
    events: [
      { t: 0.0, d: 0.65, m: N.C4, b: N.C3, ch: [N.E4, N.G4, N.Bb4] },
      { t: 0.65, d: 0.35, m: N.D4 },
      { t: 1.0, d: 0.75, m: N.E4, b: N.G2 },
      { t: 2.0, d: 0.75, m: N.G4, b: N.C3, ch: [N.E4, N.G4, N.A4] },
      { t: 3.0, d: 0.65, m: N.A4, b: N.G2 },
      { t: 3.65, d: 0.35, m: N.G4 },
      { t: 4.0, d: 1.0, m: N.F4, b: N.F3, ch: [N.A3, N.C4, N.E4] },
      { t: 5.0, d: 0.75, m: N.A4, b: N.C3 },
      { t: 6.0, d: 0.75, m: N.G4, b: N.G2, ch: [N.B3, N.D4, N.F4] },
      { t: 7.0, d: 1.0, m: N.C5, b: N.C3 }
    ],
    totalBeats: 8
  },
  fanfare: {
    bpm: 112,
    loop: 2,
    leadVoice: 'brass',
    chordVoice: 'strings',
    bassVoice: 'timpani',
    percussion: 'march',
    events: [
      { t: 0.0, d: 0.5, m: N.C4, b: N.C3, ch: [N.C4, N.E4, N.G4] },
      { t: 0.5, d: 0.5, m: N.E4 },
      { t: 1.0, d: 1.0, m: N.G4, b: N.G3 },
      { t: 2.0, d: 1.5, m: N.C5, b: N.C3, ch: [N.E4, N.G4, N.C5] },
      { t: 3.5, d: 0.5, m: N.G4 },
      { t: 4.0, d: 0.75, m: N.A4, b: N.F3, ch: [N.F4, N.A4, N.C5] },
      { t: 4.75, d: 0.75, m: N.B4, b: N.G3 },
      { t: 5.5, d: 2.5, m: N.C5, b: N.C3, ch: [N.C4, N.E4, N.G4, N.C5] }
    ],
    totalBeats: 8
  },
  'ai-music-box': {
    bpm: 92,
    loop: 2,
    leadVoice: 'musicBox',
    chordVoice: 'waltzArp',
    bassVoice: 'warm',
    percussion: 'none',
    events: [
      { t: 0.0, d: 0.65, m: N.G4, b: N.C3, arp: [N.C4, N.E4, N.G4] },
      { t: 0.65, d: 0.35, m: N.G4 },
      { t: 1.0, d: 1.0, m: N.A4, arp: [N.E4, N.G4, N.C5] },
      { t: 2.0, d: 1.0, m: N.G4, arp: [N.G4, N.E4, N.C4] },
      { t: 3.0, d: 1.0, m: N.C5, b: N.G2, arp: [N.G3, N.B3, N.D4] },
      { t: 4.0, d: 2.0, m: N.B4, arp: [N.D4, N.F4, N.B4] },
      { t: 6.0, d: 0.65, m: N.G4, b: N.G2, arp: [N.G3, N.B3, N.F4] },
      { t: 6.65, d: 0.35, m: N.G4 },
      { t: 7.0, d: 1.0, m: N.A4, arp: [N.D4, N.F4, N.B4] },
      { t: 8.0, d: 1.0, m: N.G4 },
      { t: 9.0, d: 1.0, m: N.D5, b: N.C3, arp: [N.C4, N.E4, N.G4] },
      { t: 10.0, d: 2.0, m: N.C5, bell: N.C5 }
    ],
    totalBeats: 12
  },
  'ai-midnight-jazz': {
    bpm: 126,
    loop: 2,
    leadVoice: 'mutedBrass',
    chordVoice: 'rhodes',
    bassVoice: 'walking',
    percussion: 'jazzRide',
    events: [
      { t: 0.0, d: 0.67, m: N.C4, b: N.F2, ch: [N.F3, N.A3, N.C4, N.E4] },
      { t: 0.67, d: 0.33, m: N.C4 },
      { t: 1.0, d: 1.0, m: N.D4, b: N.G2 },
      { t: 2.0, d: 1.0, m: N.C4, b: N.A2, ch: [N.G3, N.Bb3, N.D4, N.F4] },
      { t: 3.0, d: 1.0, m: N.F4, b: N.C3 },
      { t: 4.0, d: 1.67, m: N.E4, b: N.Bb2, ch: [N.Bb3, N.D4, N.F4, N.A4] },
      { t: 5.67, d: 0.33, m: N.C4, b: N.A2 },
      { t: 6.0, d: 1.0, m: N.G4, b: N.G2, ch: [N.E3, N.Bb3, N.D4, N.G4] },
      { t: 7.0, d: 1.0, m: N.F4, b: N.C3 }
    ],
    totalBeats: 8
  },
  'ai-royal-fanfare': {
    bpm: 116,
    loop: 2,
    leadVoice: 'royalBrass',
    chordVoice: 'strings',
    bassVoice: 'timpani',
    percussion: 'royalMarch',
    events: [
      { t: 0.0, d: 0.6, m: N.D4, b: N.G2, ch: [N.G3, N.B3, N.D4] },
      { t: 0.6, d: 0.4, m: N.D4 },
      { t: 1.0, d: 1.0, m: N.E4, b: N.D3 },
      { t: 2.0, d: 1.0, m: N.D4, b: N.G2, ch: [N.B3, N.D4, N.G4] },
      { t: 3.0, d: 1.0, m: N.G4, b: N.C3 },
      { t: 4.0, d: 1.6, m: N.Fs4, b: N.D3, ch: [N.A3, N.D4, N.Fs4] },
      { t: 5.6, d: 0.4, m: N.D4 },
      { t: 6.0, d: 0.8, m: N.A4, b: N.D3, ch: [N.C4, N.Fs4, N.A4] },
      { t: 6.8, d: 1.2, m: N.G4, b: N.G2, bell: N.G5 }
    ],
    totalBeats: 8
  },
  'ai-starlight-lofi': {
    bpm: 78,
    loop: 2,
    leadVoice: 'marimba',
    chordVoice: 'junoPad',
    bassVoice: 'sub',
    percussion: 'lofiChill',
    events: [
      { t: 0.0, d: 0.75, m: N.A4, b: N.D3, ch: [N.D4, N.Fs4, N.A4, N.Cs5] },
      { t: 0.75, d: 0.25, m: N.A4 },
      { t: 1.0, d: 1.0, m: N.B4, b: N.B2 },
      { t: 2.0, d: 1.0, m: N.A4, b: N.G2, ch: [N.B3, N.D4, N.Fs4, N.A4] },
      { t: 3.0, d: 1.0, m: N.D5, b: N.A2 },
      { t: 4.0, d: 1.5, m: N.Cs5, b: N.D3, ch: [N.E4, N.G4, N.B4, N.D5] },
      { t: 5.5, d: 0.5, m: N.A4, b: N.A2 },
      { t: 6.0, d: 1.0, m: N.Fs4, b: N.G2, ch: [N.A3, N.Cs4, N.E4, N.G4] },
      { t: 7.0, d: 1.0, m: N.E4, b: N.D3 }
    ],
    totalBeats: 8
  },
  'ai-neon-carnival': {
    bpm: 132,
    loop: 2,
    leadVoice: 'synthLead',
    chordVoice: 'synthBrass',
    bassVoice: 'octave',
    percussion: 'festival',
    events: [
      { t: 0.0, d: 0.5, m: N.E4, b: N.A2, ch: [N.A3, N.Cs4, N.E4], arp: [N.A4, N.Cs5, N.E5, N.A5] },
      { t: 0.5, d: 0.5, m: N.E4 },
      { t: 1.0, d: 1.0, m: N.Fs4, b: N.E3 },
      { t: 2.0, d: 1.0, m: N.E4, b: N.Fs3, ch: [N.Fs3, N.A3, N.Cs4] },
      { t: 3.0, d: 1.0, m: N.A4, b: N.D3, arp: [N.D5, N.Fs5, N.A5] },
      { t: 4.0, d: 1.5, m: N.Gs4, b: N.E3, ch: [N.E4, N.Gs4, N.B4] },
      { t: 5.5, d: 0.5, m: N.E4 },
      { t: 6.0, d: 1.0, m: N.B4, b: N.E3, arp: [N.E5, N.Gs5, N.B5] },
      { t: 7.0, d: 1.0, m: N.A4, b: N.A2, ch: [N.A3, N.Cs4, N.E4, N.A4] }
    ],
    totalBeats: 8
  }
};

function normalizeTrackId(rawId) {
  const id = String(rawId || '').trim();
  const resolved = TRACK_ALIASES[id] || id;
  return MELODIES[resolved] ? resolved : 'classic';
}

function getAudioContext() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
    musicMasterGain = audioCtx.createGain();
    musicMasterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
    musicAnalyser = audioCtx.createAnalyser();
    musicAnalyser.fftSize = 64;
    musicAnalyser.smoothingTimeConstant = 0.75;
    musicMasterGain.connect(musicAnalyser);
    musicAnalyser.connect(audioCtx.destination);
    musicFreqData = new Uint8Array(musicAnalyser.frequencyBinCount);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const len = Math.floor(ctx.sampleRate * 1.5);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  cachedNoiseBuffer = buf;
  return buf;
}

function duckMusicForSpeech() {
  if (!audioCtx || !musicMasterGain || !state.isMusicPlaying) return;
  try {
    const now = audioCtx.currentTime;
    musicMasterGain.gain.cancelScheduledValues(now);
    musicMasterGain.gain.setTargetAtTime(0.25, now, 0.08);
    if (duckRestoreTimeout) clearTimeout(duckRestoreTimeout);
    duckRestoreTimeout = setTimeout(() => {
      if (audioCtx && musicMasterGain) {
        musicMasterGain.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.25);
      }
    }, 3200);
  } catch {}
}

function scheduleTone(ctx, dest, { freq, start, dur, type = 'triangle', gainPeak = 0.16, attack = 0.02, cutoff = 1800, detune = 0 }) {
  if (!freq || dur <= 0.01) return;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (detune) osc.detune.setValueAtTime(detune, start);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(gainPeak, start + Math.min(attack, dur * 0.35));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.02);
  currentAudioNodes.push(osc);
}

function schedulePercussion(ctx, dest, kind, start, dur = 0.09) {
  if (kind === 'kick') {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, start);
    osc.frequency.exponentialRampToValueAtTime(42, start + 0.11);
    g.gain.setValueAtTime(0.22, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.13);
    osc.connect(g);
    g.connect(dest);
    osc.start(start);
    osc.stop(start + 0.14);
    currentAudioNodes.push(osc);
    return;
  }

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  if (kind === 'ride' || kind === 'hat') {
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(kind === 'ride' ? 5400 : 6800, start);
    g.gain.setValueAtTime(kind === 'ride' ? 0.045 : 0.035, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
  } else {
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(kind === 'crash' ? 3200 : 1850, start);
    g.gain.setValueAtTime(kind === 'crash' ? 0.09 : 0.06, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
  }
  src.connect(filter);
  filter.connect(g);
  g.connect(dest);
  src.start(start);
  src.stop(start + dur + 0.02);
  currentAudioNodes.push(src);
}

function scheduleTrackVoices(ctx, trackDef, dest, startTime) {
  const secPerBeat = 60 / (trackDef.bpm || 100);
  const loopCount = trackDef.loop || 2;
  const totalBeats = trackDef.totalBeats || 8;

  for (let loopIdx = 0; loopIdx < loopCount; loopIdx++) {
    const loopStart = startTime + loopIdx * (totalBeats * secPerBeat + 0.12);

    trackDef.events.forEach((ev) => {
      const t0 = loopStart + ev.t * secPerBeat;
      const dur = Math.max(0.14, ev.d * secPerBeat * 0.94);

      // Lead voice
      if (ev.m) {
        if (trackDef.leadVoice === 'musicBox' || trackDef.leadVoice === 'celesta') {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'sine', gainPeak: 0.16, attack: 0.01, cutoff: 3600 });
          scheduleTone(ctx, dest, { freq: ev.m * 2, start: t0, dur: dur * 0.65, type: 'triangle', gainPeak: 0.045, attack: 0.008, cutoff: 4800 });
        } else if (trackDef.leadVoice === 'brass' || trackDef.leadVoice === 'royalBrass') {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'sawtooth', gainPeak: 0.11, attack: 0.03, cutoff: 1850, detune: -6 });
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'sawtooth', gainPeak: 0.1, attack: 0.03, cutoff: 1850, detune: 6 });
        } else if (trackDef.leadVoice === 'mutedBrass') {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'triangle', gainPeak: 0.15, attack: 0.025, cutoff: 1350 });
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'sawtooth', gainPeak: 0.05, attack: 0.04, cutoff: 1100 });
        } else if (trackDef.leadVoice === 'marimba') {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur: Math.min(dur, 0.45), type: 'sine', gainPeak: 0.18, attack: 0.008, cutoff: 1400 });
          scheduleTone(ctx, dest, { freq: ev.m * 4, start: t0, dur: 0.09, type: 'sine', gainPeak: 0.03, attack: 0.004, cutoff: 2600 });
        } else if (trackDef.leadVoice === 'synthLead') {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'sawtooth', gainPeak: 0.11, attack: 0.015, cutoff: 2600, detune: -8 });
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'square', gainPeak: 0.06, attack: 0.015, cutoff: 2400, detune: 8 });
        } else {
          scheduleTone(ctx, dest, { freq: ev.m, start: t0, dur, type: 'triangle', gainPeak: 0.17, attack: 0.012, cutoff: 2100 });
        }
      }

      // Harmony / pad / arpeggio voice
      if (Array.isArray(ev.ch)) {
        const chDur = Math.max(dur, secPerBeat * 1.8);
        ev.ch.forEach((f) => {
          const isPad = trackDef.chordVoice === 'junoPad' || trackDef.chordVoice === 'strings';
          scheduleTone(ctx, dest, {
            freq: f,
            start: t0,
            dur: chDur,
            type: isPad ? 'sawtooth' : 'sine',
            gainPeak: isPad ? 0.035 : 0.055,
            attack: isPad ? 0.12 : 0.02,
            cutoff: isPad ? 920 : 1600,
            detune: isPad ? 7 : 0
          });
        });
      }

      if (Array.isArray(ev.arp)) {
        ev.arp.forEach((f, idx) => {
          const arpStep = secPerBeat * 0.32;
          scheduleTone(ctx, dest, {
            freq: f,
            start: t0 + idx * arpStep,
            dur: arpStep * 0.9,
            type: 'triangle',
            gainPeak: 0.065,
            attack: 0.008,
            cutoff: 3200
          });
        });
      }

      if (ev.bell) {
        scheduleTone(ctx, dest, { freq: ev.bell, start: t0, dur: secPerBeat * 1.8, type: 'sine', gainPeak: 0.11, attack: 0.006, cutoff: 5000 });
        scheduleTone(ctx, dest, { freq: ev.bell * 2, start: t0, dur: secPerBeat * 1.1, type: 'sine', gainPeak: 0.04, attack: 0.006, cutoff: 5200 });
      }

      // Bass voice
      if (ev.b) {
        const bDur = Math.max(0.18, secPerBeat * 0.95);
        scheduleTone(ctx, dest, {
          freq: ev.b,
          start: t0,
          dur: bDur,
          type: trackDef.bassVoice === 'sub' ? 'sine' : 'triangle',
          gainPeak: trackDef.bassVoice === 'octave' ? 0.14 : 0.13,
          attack: 0.015,
          cutoff: trackDef.bassVoice === 'sub' ? 320 : 680
        });
        if (trackDef.bassVoice === 'octave') {
          scheduleTone(ctx, dest, { freq: ev.b * 2, start: t0 + secPerBeat * 0.5, dur: secPerBeat * 0.42, type: 'sawtooth', gainPeak: 0.08, attack: 0.01, cutoff: 950 });
        }
      }
    });

    // Percussion layers (never scheduled on ai-music-box where percussion === 'none')
    if (trackDef.percussion !== 'none') {
      for (let beat = 0; beat < totalBeats; beat++) {
        const bTime = loopStart + beat * secPerBeat;
        if (trackDef.percussion === 'jazzRide' || trackDef.percussion === 'lightSwing') {
          schedulePercussion(ctx, dest, 'ride', bTime, 0.08);
          if (beat % 2 === 1) {
            schedulePercussion(ctx, dest, 'ride', bTime + secPerBeat * 0.66, 0.06);
            schedulePercussion(ctx, dest, 'snare', bTime, 0.07);
          }
        } else if (trackDef.percussion === 'march' || trackDef.percussion === 'royalMarch') {
          if (beat % 2 === 0) schedulePercussion(ctx, dest, 'kick', bTime);
          schedulePercussion(ctx, dest, 'snare', bTime + secPerBeat * 0.5, 0.06);
          if (beat === 0 && trackDef.percussion === 'royalMarch') {
            schedulePercussion(ctx, dest, 'crash', bTime, 0.32);
          }
        } else if (trackDef.percussion === 'lofiChill') {
          if (beat % 4 === 0 || beat % 4 === 2) schedulePercussion(ctx, dest, 'kick', bTime);
          if (beat % 2 === 1) schedulePercussion(ctx, dest, 'snare', bTime, 0.05);
        } else if (trackDef.percussion === 'festival') {
          schedulePercussion(ctx, dest, 'kick', bTime);
          schedulePercussion(ctx, dest, 'hat', bTime + secPerBeat * 0.5, 0.05);
          if (beat % 2 === 1) schedulePercussion(ctx, dest, 'snare', bTime, 0.09);
        }
      }
    }
  }

  return loopCount * (totalBeats * secPerBeat + 0.12);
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
  const trackKey = normalizeTrackId(state.currentTrack);
  state.currentTrack = trackKey;
  const trackDef = MELODIES[trackKey] || MELODIES.classic;
  stopMelody();

  state.isMusicPlaying = true;
  updateMusicUi(true);
  startMusicVisualizerLoop();

  currentPlayBus = ctx.createGain();
  currentPlayBus.gain.setValueAtTime(1, ctx.currentTime);
  currentPlayBus.connect(musicMasterGain || musicAnalyser || ctx.destination);

  const startAt = ctx.currentTime + 0.05;
  const totalDur = scheduleTrackVoices(ctx, trackDef, currentPlayBus, startAt);
  musicStopTimeout = setTimeout(stopMelody, (totalDur + 0.25) * 1000);
}

function stopMelody() {
  state.isMusicPlaying = false;
  updateMusicUi(false);
  stopMusicVisualizerLoop();
  if (musicStopTimeout) { clearTimeout(musicStopTimeout); musicStopTimeout = null; }
  currentAudioNodes.forEach((node) => { try { node.stop(); } catch {} });
  currentAudioNodes = [];
  if (currentPlayBus) {
    try { currentPlayBus.disconnect(); } catch {}
    currentPlayBus = null;
  }
}

function updateMusicUi(isPlaying) {
  const musicVisualizer = document.getElementById('musicVisualizer');
  const navMusicBtn = document.getElementById('nav-music-btn');
  const musicBtnText = document.getElementById('music-btn-text');
  const t = translations[state.currentLang] || translations.vi;
  const activeTrack = normalizeTrackId(state.currentTrack);

  musicVisualizer?.classList.toggle('playing', isPlaying);
  navMusicBtn?.classList.toggle('playing', isPlaying);
  if (musicBtnText) musicBtnText.textContent = isPlaying ? t.btnMusicStop : t.btnMusicPlay;

  document.querySelectorAll('.ai-track-card').forEach((card) => {
    const isCardActive = card.dataset.trackId === activeTrack;
    const isCardPlaying = isPlaying && isCardActive;
    card.classList.toggle('active', isCardActive);
    card.classList.toggle('playing', isCardPlaying);
    const playBtn = card.querySelector('.ai-track-play-btn');
    if (playBtn) {
      playBtn.textContent = isCardPlaying ? (t.stopTrackBtn || 'Stop') : (t.playTrackBtn || 'Play');
      playBtn.setAttribute('aria-pressed', String(isCardPlaying));
    }
  });
}

function updateActivePromptPanel() {
  const badge = document.getElementById('active-prompt-badge');
  const body = document.getElementById('active-ai-prompt-text');
  const t = translations[state.currentLang] || translations.vi;
  const trackKey = normalizeTrackId(state.currentTrack);
  const aiEntry = AI_MUSIC_PROMPTS[trackKey];
  if (badge) {
    badge.textContent = aiEntry
      ? `${t.aiPromptBadgePrefix || 'AI MUSIC PROMPT'} · ${aiEntry.trackNumber} · ${aiEntry.title.toUpperCase()}`
      : `${t.aiPromptBadgePrefix || 'AI MUSIC PROMPT'} · ${trackKey.toUpperCase()}`;
  }
  if (body) {
    body.textContent = aiEntry
      ? `${aiEntry.keyBpmMeter} — "${aiEntry.prompt}"`
      : (t.systemTrackPromptNote || 'System track active — explore all 5 AI Music Prompts below.');
  }
}

function renderAiTracksGrid() {
  const grid = document.getElementById('ai-tracks-grid');
  if (!grid) return;
  const t = translations[state.currentLang] || translations.vi;
  const activeTrack = normalizeTrackId(state.currentTrack);
  grid.replaceChildren();

  Object.values(AI_MUSIC_PROMPTS).forEach((entry) => {
    const isActive = activeTrack === entry.id;
    const isPlaying = isActive && state.isMusicPlaying;

    const card = document.createElement('article');
    card.className = 'ai-track-card' + (isActive ? ' active' : '') + (isPlaying ? ' playing' : '');
    card.dataset.trackId = entry.id;

    const top = document.createElement('div');
    top.className = 'ai-track-top';
    const num = document.createElement('span');
    num.className = 'ai-track-num tabular-nums';
    num.textContent = entry.trackNumber;
    const pill = document.createElement('span');
    pill.className = 'ai-track-meta-pill tabular-nums';
    pill.textContent = entry.keyBpmMeter;
    top.append(num, pill);

    const title = document.createElement('h3');
    title.className = 'ai-track-title';
    title.textContent = entry.title;

    const toneSpec = document.createElement('p');
    toneSpec.className = 'ai-track-spec';
    const toneStrong = document.createElement('strong');
    toneStrong.textContent = `${t.toneMoodLabel || 'Tone & Mood'}: `;
    toneSpec.append(toneStrong, document.createTextNode(entry.toneMood));

    const instSpec = document.createElement('p');
    instSpec.className = 'ai-track-spec';
    const instStrong = document.createElement('strong');
    instStrong.textContent = `${t.instrumentationLabel || 'Instrumentation'}: `;
    instSpec.append(instStrong, document.createTextNode(entry.instrumentation));

    const promptBox = document.createElement('blockquote');
    promptBox.className = 'ai-track-prompt';
    promptBox.textContent = `"${entry.prompt}"`;

    const actions = document.createElement('div');
    actions.className = 'ai-track-actions';

    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = 'ai-track-play-btn';
    playBtn.setAttribute('aria-pressed', String(isPlaying));
    playBtn.textContent = isPlaying ? (t.stopTrackBtn || 'Stop') : (t.playTrackBtn || 'Play');
    playBtn.addEventListener('click', () => {
      if (state.isMusicPlaying && state.currentTrack === entry.id) {
        stopMelody();
      } else {
        selectTrack(entry.id, { autoPlay: true, invalidateCard: true });
      }
    });

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'ai-track-copy-btn';
    copyBtn.textContent = t.copyPromptBtn || 'Copy Prompt';
    copyBtn.addEventListener('click', () => {
      navigator.clipboard?.writeText(entry.prompt).then(() => {
        showToast(t.toastPromptCopied || 'AI Music Prompt copied!', 'success');
      }).catch(() => {});
    });

    actions.append(playBtn, copyBtn);
    card.append(top, title, toneSpec, instSpec, promptBox, actions);
    grid.appendChild(card);
  });
}

function selectTrack(trackId, { autoPlay = false, invalidateCard = true } = {}) {
  const normalized = normalizeTrackId(trackId);
  const changed = state.currentTrack !== normalized;
  state.currentTrack = normalized;

  const mainSel = document.getElementById('track-select');
  if (mainSel && mainSel.value !== normalized) mainSel.value = normalized;
  const modalSel = document.getElementById('custom-track-select');
  if (modalSel && modalSel.value !== normalized) modalSel.value = normalized;

  document.querySelectorAll('#basic-tracks-strip .basic-track-btn').forEach((btn) => {
    const active = btn.dataset.trackId === normalized;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (invalidateCard && changed) {
    state.lastCardId = null;
    updateGeneratedLink();
  }

  updateActivePromptPanel();
  updateMusicUi(state.isMusicPlaying);

  if (autoPlay) {
    playMelody();
  }
}

state._renderAiTracksGrid = renderAiTracksGrid;
state._updateActivePromptPanel = updateActivePromptPanel;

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
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(450, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
      noise.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.35);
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

function setupAudioEngine() {
  const toggleMusic = () => (state.isMusicPlaying ? stopMelody() : playMelody());
  document.getElementById('musicBtn')?.addEventListener('click', toggleMusic);
  document.getElementById('nav-music-btn')?.addEventListener('click', toggleMusic);

  document.getElementById('track-select')?.addEventListener('change', (e) => {
    selectTrack(e.target.value, { autoPlay: state.isMusicPlaying, invalidateCard: true });
  });

  document.getElementById('custom-track-select')?.addEventListener('change', (e) => {
    selectTrack(e.target.value, { autoPlay: state.isMusicPlaying, invalidateCard: true });
  });

  document.querySelectorAll('#basic-tracks-strip .basic-track-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.trackId;
      if (state.isMusicPlaying && state.currentTrack === id) {
        stopMelody();
      } else {
        selectTrack(id, { autoPlay: true, invalidateCard: true });
      }
    });
  });

  const promptPanel = document.getElementById('ai-prompts-panel');
  const togglePromptsBtn = document.getElementById('toggle-ai-prompts-btn');
  togglePromptsBtn?.addEventListener('click', () => {
    if (!promptPanel) return;
    const willOpen = promptPanel.hidden;
    promptPanel.hidden = !willOpen;
    togglePromptsBtn.setAttribute('aria-expanded', String(willOpen));
    const t = translations[state.currentLang] || translations.vi;
    const btnTextEl = document.getElementById('ai-prompts-btn-text');
    if (btnTextEl) btnTextEl.textContent = willOpen ? t.aiPromptsBtnHide : t.aiPromptsBtnShow;
    updateActivePromptPanel();
  });

  document.getElementById('copy-ai-prompt-btn')?.addEventListener('click', () => {
    const t = translations[state.currentLang] || translations.vi;
    const trackKey = normalizeTrackId(state.currentTrack);
    const aiEntry = AI_MUSIC_PROMPTS[trackKey] || AI_MUSIC_PROMPTS['ai-music-box'];
    navigator.clipboard?.writeText(aiEntry.prompt).then(() => {
      showToast(t.toastPromptCopied || 'Đã sao chép AI Music Prompt!', 'success');
    }).catch(() => {});
  });

  renderAiTracksGrid();
  selectTrack(state.currentTrack, { autoPlay: false, invalidateCard: false });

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
        state.lastCardId = null;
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

  previewBtn?.addEventListener('click', () => applyPersonalization({ closeModal: true }));

  async function copyShareLink(saveToApi = true) {
    const input = document.getElementById('generated-share-link');
    if (!input) return;
    if (saveToApi) {
      await saveCardToBackendOrFallback();
    }
    input.select();
    const t = translations[state.currentLang] || translations.vi;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(input.value);
        showToast(t.toastLinkCopied, 'success');
        playSfx('chimes');
        return;
      } catch {}
    }
    showToast(t.toastCopyManual || 'Link ready! Please copy manually.', 'info');
  }

  copyLinkBtn?.addEventListener('click', () => copyShareLink(true));
  copyShareBtn?.addEventListener('click', async () => {
    if (copyShareBtn.disabled) return;
    copyShareBtn.disabled = true;
    try {
      applyPersonalization({ closeModal: false });
      await copyShareLink(true);
    } finally {
      copyShareBtn.disabled = false;
    }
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
    const t = translations[state.currentLang] || translations.vi;
    showToast(perfEcoMode ? (t.ecoModeOn || 'Eco 60FPS Stabilizer Enabled') : (t.ecoModeOff || 'High Visual FX Mode Enabled'), 'info');
  });

  function updateNetworkIndicator() {
    const online = navigator.onLine !== false;
    const t = translations[state.currentLang] || translations.vi;
    if (netStatusEl) netStatusEl.textContent = online ? (t.netOnline || 'ONLINE') : (t.netOffline || 'OFFLINE READY');
    fpsPill?.classList.toggle('offline', !online);
  }
  state._updateNetworkIndicator = updateNetworkIndicator;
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
  getTracks: () => TRACK_CATALOG.map((tr) => tr.id),
  getAiPrompts: () => ({ ...AI_MUSIC_PROMPTS }),
  getCardState: () => ({
    to: state.recipientName,
    from: state.senderName,
    age: state.age,
    message: state.customMessage,
    lang: state.currentLang,
    trackId: state.currentTrack,
    includeCake: state.includeCake,
    lastCardId: state.lastCardId
  }),
  getLastVoiceUtterance: () => state.lastVoiceUtterance,
  getLastSfxPlayed: () => state.lastSfxPlayed,
  getSfxHistory: () => [...state.sfxHistory],
  speakGiftGreeting: (lang) => speakGiftGreeting(lang)
};
window.__AUG_BIRTHDAY_DEBUG__ = window.__birthdayDebug;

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
      state.lastCardId = null;
      updateLanguage(e.target.value);
      updateGeneratedLink();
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
