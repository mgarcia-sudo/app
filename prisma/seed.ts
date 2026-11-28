import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { addUtcDays, businessToday } from "../lib/dates";

const prisma = new PrismaClient();

const password = "batchhouse";

type Step = {
  id: string;
  locationId: string;
  daysAgo: number;
  lotNumber: string;
  product: string;
  stage: string;
  input: number;
  output: number;
  staff: string;
  notes: string;
};

const steps: Step[] = [
  {
    id: "batch_bd_harvest",
    locationId: "loc_harbor",
    daysAgo: 40,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Harvest",
    input: 18200,
    output: 17840,
    staff: "Manny Reyes",
    notes: "Demo · Wet weight off the north tables, room 2.",
  },
  {
    id: "batch_bd_buck",
    locationId: "loc_harbor",
    daysAgo: 40,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Buck",
    input: 17840,
    output: 16920,
    staff: "Luis Ortega",
    notes: "Demo · Fan leaves pulled before the dry room.",
  },
  {
    id: "batch_bd_dry",
    locationId: "loc_mission",
    daysAgo: 28,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Dry",
    input: 16920,
    output: 4060,
    staff: "Amina Cole",
    notes: "Demo · 12-day hang. Room log says 60°F.",
  },
  {
    id: "batch_bd_trim",
    locationId: "loc_mission",
    daysAgo: 19,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Hand trim",
    input: 4060,
    output: 2840,
    staff: "Luis Ortega",
    notes: "Demo · Sugar leaf set aside for the lab.",
  },
  {
    id: "batch_bd_cure",
    locationId: "loc_mission",
    daysAgo: 12,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Cure",
    input: 2840,
    output: 2695,
    staff: "Amina Cole",
    notes: "Demo · Jars burped, day 7 of cure.",
  },
  {
    id: "batch_bd_pack",
    locationId: "loc_mission",
    daysAgo: 5,
    lotNumber: "BD-2418",
    product: "Blue Dream",
    stage: "Package",
    input: 2695,
    output: 2620,
    staff: "Priya Shah",
    notes: "Demo · Eighths and a short pre-roll run.",
  },
  {
    id: "batch_gl_harvest",
    locationId: "loc_harbor",
    daysAgo: 24,
    lotNumber: "GL-2422",
    product: "Gelato",
    stage: "Harvest",
    input: 14600,
    output: 14220,
    staff: "Amina Cole",
    notes: "Demo · South benches, two tables.",
  },
  {
    id: "batch_gl_buck",
    locationId: "loc_harbor",
    daysAgo: 24,
    lotNumber: "GL-2422",
    product: "Gelato",
    stage: "Buck",
    input: 14220,
    output: 13580,
    staff: "Luis Ortega",
    notes: "Demo · Bucked the same afternoon.",
  },
  {
    id: "batch_gl_dry",
    locationId: "loc_mission",
    daysAgo: 14,
    lotNumber: "GL-2422",
    product: "Gelato",
    stage: "Dry",
    input: 13580,
    output: 3665,
    staff: "Amina Cole",
    notes: "Demo · Dried a day long. Flower came off slightly crisp.",
  },
  {
    id: "batch_gl_trim",
    locationId: "loc_mission",
    daysAgo: 7,
    lotNumber: "GL-2422",
    product: "Gelato",
    stage: "Hand trim",
    input: 3665,
    output: 2410,
    staff: "Priya Shah",
    notes: "Demo · Hand trim, afternoon crew.",
  },
  {
    id: "batch_gl_cure",
    locationId: "loc_mission",
    daysAgo: 2,
    lotNumber: "GL-2422",
    product: "Gelato",
    stage: "Cure",
    input: 2410,
    output: 2335,
    staff: "Amina Cole",
    notes: "Demo · Still curing. Do not package yet.",
  },
  {
    id: "batch_wc_harvest",
    locationId: "loc_harbor",
    daysAgo: 52,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Harvest",
    input: 21050,
    output: 20610,
    staff: "Manny Reyes",
    notes: "Demo · Full room harvest.",
  },
  {
    id: "batch_wc_buck",
    locationId: "loc_harbor",
    daysAgo: 52,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Buck",
    input: 20610,
    output: 19440,
    staff: "Luis Ortega",
    notes: "Demo · Large fan leaves, slow buck.",
  },
  {
    id: "batch_wc_dry",
    locationId: "loc_mission",
    daysAgo: 40,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Dry",
    input: 19440,
    output: 4280,
    staff: "Amina Cole",
    notes: "Demo · Overdried. Yield came in light.",
  },
  {
    id: "batch_wc_trim",
    locationId: "loc_mission",
    daysAgo: 33,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Machine trim",
    input: 4280,
    output: 2480,
    staff: "Luis Ortega",
    notes: "Demo · Machine trim after the light dry.",
  },
  {
    id: "batch_wc_cure",
    locationId: "loc_mission",
    daysAgo: 26,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Cure",
    input: 2480,
    output: 2360,
    staff: "Amina Cole",
    notes: "Demo · Cure finished.",
  },
  {
    id: "batch_wc_pack",
    locationId: "loc_mission",
    daysAgo: 18,
    lotNumber: "WC-2411",
    product: "Wedding Cake",
    stage: "Package",
    input: 2360,
    output: 2290,
    staff: "Priya Shah",
    notes: "Demo · Packed to order for the shop.",
  },
  {
    id: "batch_ok_harvest",
    locationId: "loc_harbor",
    daysAgo: 46,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Harvest",
    input: 12840,
    output: 12590,
    staff: "Manny Reyes",
    notes: "Demo · Room 1, single table.",
  },
  {
    id: "batch_ok_buck",
    locationId: "loc_harbor",
    daysAgo: 46,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Buck",
    input: 12590,
    output: 11940,
    staff: "Luis Ortega",
    notes: "Demo · Bucked and tagged.",
  },
  {
    id: "batch_ok_dry",
    locationId: "loc_mission",
    daysAgo: 34,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Dry",
    input: 11940,
    output: 3220,
    staff: "Amina Cole",
    notes: "Demo · Even dry, no crisp tips.",
  },
  {
    id: "batch_ok_trim",
    locationId: "loc_mission",
    daysAgo: 27,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Hand trim",
    input: 3220,
    output: 2315,
    staff: "Priya Shah",
    notes: "Demo · Tight trim, small buds kept whole.",
  },
  {
    id: "batch_ok_cure",
    locationId: "loc_mission",
    daysAgo: 21,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Cure",
    input: 2315,
    output: 2200,
    staff: "Amina Cole",
    notes: "Demo · Cure loss was ordinary.",
  },
  {
    id: "batch_ok_pack",
    locationId: "loc_mission",
    daysAgo: 15,
    lotNumber: "OK-2407",
    product: "OG Kush",
    stage: "Package",
    input: 2200,
    output: 2148,
    staff: "Priya Shah",
    notes: "Demo · Jars labeled OK-2407.",
  },
  {
    id: "batch_pr_harvest",
    locationId: "loc_harbor",
    daysAgo: 36,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Harvest",
    input: 9800,
    output: 9550,
    staff: "Manny Reyes",
    notes: "Demo · Smaller table, airy flower.",
  },
  {
    id: "batch_pr_buck",
    locationId: "loc_harbor",
    daysAgo: 36,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Buck",
    input: 9550,
    output: 9020,
    staff: "Luis Ortega",
    notes: "Demo · Bucked into the Mission bins.",
  },
  {
    id: "batch_pr_dry",
    locationId: "loc_mission",
    daysAgo: 25,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Dry",
    input: 9020,
    output: 2435,
    staff: "Amina Cole",
    notes: "Demo · Dry finished on schedule.",
  },
  {
    id: "batch_pr_trim",
    locationId: "loc_mission",
    daysAgo: 17,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Hand trim",
    input: 2435,
    output: 1580,
    staff: "Luis Ortega",
    notes: "Demo · Airy flower, trim yield on the low side.",
  },
  {
    id: "batch_pr_cure",
    locationId: "loc_mission",
    daysAgo: 10,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Cure",
    input: 1580,
    output: 1510,
    staff: "Amina Cole",
    notes: "Demo · Short cure, ready to pack.",
  },
  {
    id: "batch_pr_pack",
    locationId: "loc_mission",
    daysAgo: 3,
    lotNumber: "PR-2415",
    product: "Pink Rozay",
    stage: "Package",
    input: 1510,
    output: 1472,
    staff: "Priya Shah",
    notes: "Demo · Packed this week.",
  },
  {
    id: "batch_sd_harvest",
    locationId: "loc_harbor",
    daysAgo: 4,
    lotNumber: "SD-2429",
    product: "Sour Diesel",
    stage: "Harvest",
    input: 16770,
    output: 16390,
    staff: "Amina Cole",
    notes: "Demo · Cut in the morning. Still in harvest bins.",
  },
  {
    id: "batch_sd_buck",
    locationId: "loc_harbor",
    daysAgo: 1,
    lotNumber: "SD-2429",
    product: "Sour Diesel",
    stage: "Buck",
    input: 16390,
    output: 15610,
    staff: "Luis Ortega",
    notes: "Demo · Bucked and staged for the dry room.",
  },
  {
    id: "batch_lr_extract",
    locationId: "loc_richmond",
    daysAgo: 16,
    lotNumber: "LR-2418",
    product: "Live Resin",
    stage: "Extract",
    input: 2400,
    output: 336,
    staff: "Manny Reyes",
    notes: "Demo · Run logged against Blue Dream sugar leaf.",
  },
  {
    id: "batch_lr_pack",
    locationId: "loc_richmond",
    daysAgo: 9,
    lotNumber: "LR-2418",
    product: "Live Resin",
    stage: "Package",
    input: 336,
    output: 328,
    staff: "Priya Shah",
    notes: "Demo · 1 g jars.",
  },
  {
    id: "batch_gm_infuse",
    locationId: "loc_richmond",
    daysAgo: 11,
    lotNumber: "GM-2420",
    product: "Gummies 10mg",
    stage: "Infuse",
    input: 860,
    output: 820,
    staff: "Priya Shah",
    notes: "Demo · Gummy blend for the 10 mg SKU.",
  },
  {
    id: "batch_gm_pack",
    locationId: "loc_richmond",
    daysAgo: 6,
    lotNumber: "GM-2420",
    product: "Gummies 10mg",
    stage: "Package",
    input: 820,
    output: 790,
    staff: "Amina Cole",
    notes: "Demo · Tins of 20.",
  },
];

const staffIds: Record<string, string> = {
  "Manny Reyes": "user_manny",
  "Amina Cole": "user_amina",
  "Luis Ortega": "user_luis",
};

async function main() {
  const passwordHash = await bcrypt.hash(password, 10);
  const today = businessToday();

  const users = [
    { id: "user_manny", email: "manny@batchhouse.demo", name: "Manny Reyes", role: "owner" },
    { id: "user_amina", email: "amina@batchhouse.demo", name: "Amina Cole", role: "staff" },
    { id: "user_luis", email: "luis@batchhouse.demo", name: "Luis Ortega", role: "staff" },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { email: user.email, name: user.name, role: user.role, passwordHash },
      create: { ...user, passwordHash },
    });
  }

  const locations = [
    {
      id: "loc_harbor",
      name: "Harbor Greenhouse",
      code: "HBR",
      kind: "Cultivation",
      address: "1840 Wood Street, Oakland",
      active: true,
    },
    {
      id: "loc_mission",
      name: "Mission Dry Room",
      code: "MSN",
      kind: "Post-harvest",
      address: "920 Harrison Street, Oakland",
      active: true,
    },
    {
      id: "loc_richmond",
      name: "Point Richmond Lab",
      code: "RCH",
      kind: "Processing",
      address: "412 Cutting Blvd, Richmond",
      active: true,
    },
    {
      id: "loc_eastmont",
      name: "Eastmont Pop-up",
      code: "EST",
      kind: "Cultivation",
      address: "4415 Foothill Blvd, Oakland",
      active: false,
    },
  ];

  for (const location of locations) {
    await prisma.location.upsert({
      where: { id: location.id },
      update: location,
      create: location,
    });
  }

  await prisma.batch.deleteMany({ where: { demo: true } });

  await prisma.batch.createMany({
    data: steps.map((step) => {
      const date = addUtcDays(today, -step.daysAgo);
      const location = locations.find((item) => item.id === step.locationId)!;
      return {
        id: step.id,
        locationId: step.locationId,
        date,
        lotNumber: step.lotNumber,
        product: step.product,
        stage: step.stage,
        inputWeightG: step.input,
        outputWeightG: step.output,
        staffName: step.staff,
        notes: step.notes,
        demo: true,
        createdById: staffIds[step.staff] ?? null,
        createdAt: date,
        updatedAt: date,
        searchText: [step.lotNumber, step.product, step.stage, step.staff, step.notes, location.name, location.code]
          .join(" ")
          .toLowerCase(),
      };
    }),
  });

  console.log(`Seeded ${users.length} demo users, ${locations.length} locations, and ${steps.length} demo batches.`);
  console.log(`Demo password for every sample login: ${password}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
