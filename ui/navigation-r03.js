(function(root){'use strict';
/* R01 — V3 navigation inventory, not yet mounted. No game state writes. */
const groups=[
  [
    "로비",
    [
      [
        "dashboard",
        "구단 현황"
      ]
    ]
  ],
  [
    "선수단",
    [
      [
        "squad",
        "선수단"
      ],
      [
        "tactics",
        "전술"
      ],
      [
        "reserveTeam212",
        "2군"
      ],
      [
        "operations",
        "계약"
      ],
      [
        "facilities",
        "시설"
      ]
    ]
  ],
  [
    "경기",
    [
      [
        "match",
        "경기 시작"
      ],
      [
        "league",
        "리그"
      ],
      [
        "cupSchedule194",
        "컵대회"
      ],
      [
        "challengeCups",
        "월드 리그"
      ],
      [
        "difficulty",
        "난이도"
      ],
      [
        "pkPractice266",
        "연습"
      ]
    ]
  ],
  [
    "이적시장",
    [
      [
        "market",
        "선수 이적"
      ],
      [
        "marketItems",
        "이적 아이템"
      ]
    ]
  ],
  [
    "카드",
    [
      [
        "cards",
        "보관함"
      ],
      [
        "enhance",
        "강화"
      ],
      [
        "trade",
        "트레이드"
      ],
      [
        "traits",
        "특성"
      ],
      [
        "immortal226",
        "불멸 강화"
      ],
      [
        "growthUpgrade",
        "그로스"
      ],
      [
        "starRoad",
        "스타로드"
      ],
      [
        "positionUpgrade",
        "포지션"
      ],
      [
        "theList",
        "더 리스트"
      ]
    ]
  ],
  [
    "상점",
    [
      [
        "shop",
        "선수팩"
      ],
      [
        "shopItems",
        "아이템"
      ],
      [
        "packs",
        "팩 개봉"
      ],
      [
        "items",
        "보유 아이템"
      ],
      [
        "capsule",
        "RED"
      ],
      [
        "legendCapsule",
        "LEGEND"
      ],
      [
        "pioneersCapsule",
        "PIONEERS"
      ],
      [
        "momentCapsule",
        "ONE MOMENT"
      ],
      [
        "ballonCapsule",
        "BALLON D’OR"
      ],
      [
        "lnCapsule",
        "LOST NATIONS"
      ]
    ]
  ]
];
const utilities=[
  [
    "coach",
    "감독"
  ],
  [
    "gifts",
    "선물함"
  ],
  [
    "missions",
    "미션"
  ],
  [
    "news",
    "소식"
  ],
  [
    "archive",
    "기록실"
  ],
  [
    "immortalArchive226",
    "베스트 11"
  ],
  [
    "trophies206",
    "트로피"
  ],
  [
    "collection",
    "컬렉션"
  ],
  [
    "hallRed",
    "RED 명예의 전당"
  ],
  [
    "hallLegend",
    "LEGEND 명예의 전당"
  ],
  [
    "hallMoment",
    "ONE MOMENT 명예의 전당"
  ],
  [
    "hallBallon",
    "BALLON D’OR 명예의 전당"
  ],
  [
    "hallPioneers",
    "PIONEERS 명예의 전당"
  ],
  [
    "hallLN",
    "LOST NATIONS 명예의 전당"
  ]
];
const cups=["leagueCup","worldCup","europaPro","worldLegend","oneChamp","derbyShield","nationsLegend","legendarySilver","legendaryGold"];
const aliases=Object.freeze({hall:'hallRed'});
const entryRoutes=Object.freeze(['start']);
const utilitySections=Object.freeze({account:['coach','gifts','missions'],records:['archive','immortalArchive226','trophies206','collection','hallRed','hallLegend','hallMoment','hallBallon','hallPioneers','hallLN'],news:['news']});
const secondarySections=Object.freeze({cards:{primary:['cards','enhance','trade'],more:['traits','immortal226','growthUpgrade','starRoad','positionUpgrade','theList']},shop:{primary:['shop','shopItems','packs'],more:['items','capsule','legendCapsule','pioneersCapsule','momentCapsule','ballonCapsule','lnCapsule']}});
function owner(route){const id=aliases[route]||route;if(cups.includes(id))return 2;return groups.findIndex(g=>g[1].some(e=>e[0]===id));}

root.ElevosNavigationR03=Object.freeze({groups,utilities,cups,owner,utilitySections,secondarySections});
})(globalThis);
