  function clothes(s) {
    var days = s.nights + 1;
    return s.laundry ? Math.min(days, 5) : Math.min(days, 14);
  }

  // Each item: id, group, name, optional note, show(s), optional qty q(s)
  var ITEMS = [
    // Documents
    { id: "passport", g: "Documents", n: "Passport and visa", note: "Many countries want 6 months of validity. Check your destination's rule", show: function (s) { return s.intl; } },
    { id: "idcard", g: "Documents", n: "Photo ID", show: function (s) { return !s.intl; } },
    { id: "tickets", g: "Documents", n: "Tickets and booking confirmations", note: "Keep an offline copy on your phone", show: function () { return true; } },
    { id: "insurance", g: "Documents", n: "Travel insurance details", show: function (s) { return s.intl || s.type === "trek"; } },
    { id: "permits", g: "Documents", n: "Trek permits and ID copies", show: function (s) { return s.type === "trek"; } },
    { id: "licence", g: "Documents", n: "Driving licence and vehicle papers", note: "Abroad, check if you need an international permit", show: function (s) { return s.type === "road"; } },
    { id: "money", g: "Documents", n: "Cards and some cash", show: function () { return true; } },

    // Clothing
    { id: "underwear", g: "Clothing", n: "Underwear", q: clothes, show: function () { return true; } },
    { id: "socks", g: "Clothing", n: "Socks", q: clothes, show: function (s) { return (s.type !== "beach" || s.climate === "cold") && s.type !== "trek"; } },
    { id: "woolsocks", g: "Clothing", n: "Wool trekking socks", q: function (s) { return Math.min(Math.max(2, Math.ceil(s.nights / 2)), 5); }, show: function (s) { return s.type === "trek"; } },
    { id: "tops", g: "Clothing", n: "Tops", q: clothes, show: function (s) { return s.type !== "work"; } },
    { id: "bottoms", g: "Clothing", n: "Trousers or shorts", q: function (s) { return Math.max(1, Math.ceil(clothes(s) / 2)); }, show: function (s) { return s.type !== "work"; } },
    { id: "sleepwear", g: "Clothing", n: "Sleepwear", show: function () { return true; } },
    { id: "swim", g: "Clothing", n: "Swimwear", q: function () { return 2; }, show: function (s) { return s.type === "beach"; } },
    { id: "formal", g: "Clothing", n: "Work outfits", note: "Covers tops and trousers for work days", q: function (s) { return Math.min(s.nights, 4); }, show: function (s) { return s.type === "work"; } },
    { id: "lightjacket", g: "Clothing", n: "Light jacket", show: function (s) { return s.climate === "mild" || s.climate === "wet"; } },
    { id: "fleece", g: "Clothing", n: "Warm mid layer", show: function (s) { return s.climate === "cold" || s.type === "trek"; } },
    { id: "down", g: "Clothing", n: "Insulated jacket", show: function (s) { return s.climate === "cold" || s.type === "trek"; } },
    { id: "rain", g: "Clothing", n: "Waterproof jacket", show: function (s) { return s.climate === "wet" || s.type === "trek"; } },
    { id: "beanie", g: "Clothing", n: "Beanie and gloves", show: function (s) { return s.climate === "cold" || s.type === "trek"; } },
    { id: "hat", g: "Clothing", n: "Sun hat", show: function (s) { return s.climate === "hot" || s.type === "beach" || s.type === "trek"; } },
    { id: "sunglasses", g: "Clothing", n: "Sunglasses", show: function (s) { return s.climate !== "cold" || s.type === "trek"; } },
    { id: "walkshoes", g: "Clothing", n: "Comfortable walking shoes", show: function (s) { return s.type !== "trek"; } },
    { id: "boots", g: "Clothing", n: "Broken-in trekking boots", note: "Wear them on the plane or bus to save bag space", show: function (s) { return s.type === "trek"; } },
    { id: "sandals", g: "Clothing", n: "Sandals or flip-flops", show: function (s) { return (s.type === "beach" || s.climate === "hot") && s.climate !== "cold"; } },

    // Toiletries and health
    { id: "toothbrush", g: "Toiletries and health", n: "Toothbrush and toothpaste", show: function () { return true; } },
    { id: "deodorant", g: "Toiletries and health", n: "Deodorant and basic toiletries", show: function () { return true; } },
    { id: "sunscreen", g: "Toiletries and health", n: "Sunscreen", show: function (s) { return s.climate === "hot" || s.type === "beach" || s.type === "trek"; } },
    { id: "lipbalm", g: "Toiletries and health", n: "Lip balm with SPF", show: function (s) { return s.climate === "cold" || s.type === "trek"; } },
    { id: "meds", g: "Toiletries and health", n: "Your regular medicines", show: function () { return true; } },
    { id: "firstaid", g: "Toiletries and health", n: "Small first-aid kit", note: "Plasters, pain relief, rehydration salts", show: function (s) { return s.type === "trek" || s.type === "road" || s.intl; } },
    { id: "blister", g: "Toiletries and health", n: "Blister plasters", show: function (s) { return s.type === "trek"; } },
    { id: "altmeds", g: "Toiletries and health", n: "Altitude advice from your doctor", note: "Ask before the trip. Risk starts when you sleep above about 2,450 m", show: function (s) { return s.type === "trek"; } },
    { id: "towel", g: "Toiletries and health", n: "Quick-dry towel", show: function (s) { return s.type === "beach" || s.type === "trek"; } },

    // Electronics
    { id: "phone", g: "Electronics", n: "Phone and charger", show: function () { return true; } },
    { id: "powerbank", g: "Electronics", n: "Power bank", note: "Cabin bag only, never checked. Keep it under 100 Wh and check your airline's rules on using it in flight", show: function () { return true; } },
    { id: "adapter", g: "Electronics", n: "Travel plug adapter", show: function (s) { return s.intl; } },
    { id: "earphones", g: "Electronics", n: "Earphones", show: function () { return true; } },
    { id: "laptop", g: "Electronics", n: "Laptop and charger", show: function (s) { return s.type === "work"; } },
    { id: "mount", g: "Electronics", n: "Phone mount and car charger", show: function (s) { return s.type === "road"; } },
    { id: "camera", g: "Electronics", n: "Camera, spare battery and memory cards", show: function (s) { return s.camera; } },
    { id: "headlamp", g: "Electronics", n: "Headlamp with spare batteries", show: function (s) { return s.type === "trek"; } },

    // Gear
    { id: "pack", g: "Gear", n: "Trekking backpack with rain cover", show: function (s) { return s.type === "trek"; } },
    { id: "poles", g: "Gear", n: "Trekking poles", show: function (s) { return s.type === "trek"; } },
    { id: "drybags", g: "Gear", n: "Dry bags", q: function () { return 3; }, show: function (s) { return s.type === "trek" || s.climate === "wet"; } },
    { id: "bottle", g: "Gear", n: "Water bottle", note: "Aim for about 2 litres of capacity on trails", show: function () { return true; } },
    { id: "snacks", g: "Gear", n: "Trail snacks", show: function (s) { return s.type === "trek" || s.type === "road"; } },
    { id: "daypack", g: "Gear", n: "Small daypack", show: function (s) { return s.type !== "trek"; } },
    { id: "beachbag", g: "Gear", n: "Beach bag and waterproof phone pouch", show: function (s) { return s.type === "beach"; } },
    { id: "umbrella", g: "Gear", n: "Compact umbrella", show: function (s) { return s.climate === "wet" && s.type !== "trek"; } },
    { id: "laundrybag", g: "Gear", n: "Laundry bag", show: function (s) { return !s.laundry && s.nights > 3; } },
    { id: "lock", g: "Gear", n: "Small padlock", show: function () { return true; } }
  ];
