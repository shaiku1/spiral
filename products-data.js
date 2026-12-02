// Product catalogue migrated from the old spiralvalve.com product pages.
// specs: "## Variant title | /optional/image" starts a table; "Label: value" lines are its rows.
const P = '/images/products/';

export const PRODUCTS = [
  {
    name: 'Actuator Ball Valve', category: 'automation', featured: 1, image: '/images/actuator-ball-valve-spiral-make.webp',
    summary: 'Ball valve with electric, pneumatic or hydraulic actuation for remote and automated control of process lines.',
    description: 'Cast steel or stainless steel ball valve fitted with an actuator, so it can be opened and closed remotely or by a control system instead of by hand.\n\nAvailable with screwed, socket weld or flanged ends, and with PTFE or filled PTFE seats for higher temperatures.',
    specs: `## Technical Specification
Body: ASTM A216 Gr. WCB / ASTM A351 Gr. CF8 / CF8M
Ball: ASTM A351 Gr. CF8 / CF8M
Stem: Stainless Steel AISI 304 / AISI 316 / AISI 410
Gland: Stainless Steel AISI 304 / AISI 316 / M.S.
Seat Packing: PTFE (Glass Filled, Carbon Filled, Teflon optional for high temperature)
End Connection: Screwed BSP / NPT to ANSI B16.11; Flanged to ANSI B16.5 Class 150 / 300
On request: Table D / F flanges, Triclover ends, socket weld ends`,
  },
  {
    name: 'Ball Valve', category: 'manual', featured: 1, image: '/images/BALL-VALVE-LEVER-GEAR.png',
    summary: 'A quarter-turn valve with a reliable, tight shutoff. Lever or gear operated, flanged or threaded.',
    description: 'Available as a flanged ball valve in ASA 150 and 300 class, and as a threaded two-piece or three-piece ball valve in 150 and 800 class.\n\nDesigned to ISO 17292 / BS 5351 / ASME B16.34 and tested to API 598 / BS 6755.',
    specs: `## Ball Valve | /images/ball-valve-qtbwb0vc2rxs4zqz3forth4hspezg8vu1pguny4glk.webp
Body: ASTM A216 Gr. WCB / ASTM A351 Gr. CF8 / CF8M / CF3M
Ball: SS 304 / SS 316 / SS 316L
Seal & Seating: PTFE
Stem: SS 410 / SS 304 / SS 316
Gland Packing: PTFE
Gland: SS 410 / SS 304 / SS 316
Class: ASA 150 / ASA 300 #
Lever: MS + Zinc Plated / S. Steel
Design & Mfg. Std: ISO 17292 / BS 5351 / ASME B16.34
Testing & Inspection: API 598 / BS 6755
Face to Face: ASME B16.10
End Connections: ASME B16.5
Available on request: Fire safe design, extended spindle, anti-static stem, GFT / CFT seat
## Ball Valve Threaded Type | ${P}ball-valve-threaded.png
Body: WCB / Carbon Steel / SS 304 / SS 316
Ball: ASTM A351 Gr. CF8 / CF8M
Stem: AISI 304 / AISI 316
Seal & Seating: PTFE
Mfg. Std: BS 5351
Testing Std: BS 6755
End Connections: Screwed to BSP / BSPT / NPT / Socket Weld
Design: Two Pc / Three Pc
Class: 150 / 800 #`,
  },
  {
    name: 'Teflon Lined Valve', category: 'manual', featured: 1, image: '/images/image_2023-10-22_190926180.png',
    summary: 'PFA / FEP lined ball and butterfly valves with a 3 mm minimum lining that resists chemical corrosion.',
    description: 'Teflon lined ball valves and butterfly valves with PFA or FEP lining on all wetted parts, for aggressive and high-purity fluids.\n\nEvery valve is hydro tested (body 15 kg, seat 10 kg) and spark tested at 15 kV DC to check lining integrity.',
    specs: `## Teflon Lined Ball Valve | /images/image_2023-10-22_190926180.png
Design Std: BS551
Body: DI / ASTM A216 Gr. WCB / CF8 / CF8M
Ball: DI / ASTM A216 Gr. WCB / CF8 / CF8M
Lining: PFA / FEP
Lining Thickness: 3 mm minimum
Flanged Connection: ANSI B16.5 #150 / customer requirement
Seat Ring: PTFE
Gland Packing: PTFE Chevron Packing
Gland Washer: PTFE
Thrust Washer: S.S.
Disc Spring: Spring steel
Gland Cover: WCB / SS
Handle, Lock Bolt, Bolts, Nuts & Washer: MS / SS
Pressure Test: Body 15 kg, Seat 10 kg (Hydro)
Temperature: FEP 160°C / FEP 200°C
Spark Test: 15 kV DC
## Teflon Lined Butterfly Valve | ${P}teflon-lined-valve-2.png
Design Std: BS551
Body: DI / ASTM A216 Gr. WCB / CF8 / CF8M
Disc: DI / ASTM A216 Gr. WCB / CF8 / CF8M
Lining: PFA / FEP
Lining Thickness: 3 mm minimum
Flanged Connection: ANSI B16.5 #150 / customer requirement
Seat Ring: PTFE
Gland Packing: PTFE Chevron Packing
Gland Washer: PTFE
Thrust Washer: S.S.
Disc Spring: Spring steel
Gland Cover: WCB / SS
Handle, Lock Bolt, Bolts, Nuts & Washer: MS / SS
Pressure Test: Body 15 kg, Seat 10 kg (Hydro)
Temperature: FEP 160°C / FEP 200°C
Spark Test: 15 kV DC`,
  },
  {
    name: 'Jacketed Ball Valve', category: 'manual', featured: 1, image: '/images/image_2023-10-22_191924743.png',
    summary: 'A heating or cooling jacket around the body keeps viscous or sensitive media at the right temperature.',
    description: 'Ball valve with an MS jacket around the body for circulating steam, hot oil or coolant, with a choice of virgin, glass filled or carbon filled PTFE seals.\n\nDesigned to BS 5351, flanged to ANSI B16.5 Class 150, in sizes from 25 mm to 200 mm.',
    specs: `## Technical Specification
Body: MS / SS 304 / SS 316
Ball: SS 304 / SS 316
Seal: PTFE Virgin / PTFE Glass Filled / PTFE Carbon Filled
Jacket: MS
Valve Design: BS 5351
Pressure Design: BS 6755 Part II
End Connection: Flanged to ANSI B16.5 Class 150
Size: 25 mm to 200 mm`,
  },
  {
    name: 'Flush Bottom Valve', category: 'manual', featured: 1, image: '/images/image_2023-10-22_191202738.png',
    summary: 'The seat sits flush with the tank bottom for complete, residue-free drainage.',
    description: 'Mounted at the bottom of reactors and tanks so the contents drain completely with no dead space. Available as a flush bottom Y valve (tank-to-open, wheel operated) and as a flush bottom ball valve (lever operated).\n\nAll wetted parts in SS 316.',
    specs: `## Flush Bottom Y Valve | /images/image_2023-10-22_191202738.png
Body: SS 316
Bonnet: SS 316
Disc: SS 316
Spindle: SS 316
Gland Bush: SS 316
Design: Tank to Open
Pressure: 25 kg/cm² Body (Hydro)
Seat: PTFE / Metal to metal
End Connection: Flanged to ANSI B16.1 FF [150#]
Operation: Manual Wheel Operated
Size: 25 mm to 150 mm
## Flush Bottom Ball Valve | ${P}flush-bottom-valve-2.png
Body: SS 316
Ball: SS 316
Gland Packing: PTFE
Seal & Seating: PTFE
Stem: SS 316
Gland: SS 316
Class: ASA [150#]
Lever: MS + Zinc Plated / S. Steel`,
  },
  {
    name: 'Gate Valve', category: 'manual', featured: 1, image: '/images/image_2023-10-23_210007279.png',
    summary: 'Linear-motion on/off control with minimal pressure drop, available in 150 / 300 # flanged and 800 # forged designs.',
    description: 'Cast gate valves in 150 and 300 class to API 600, flanged to ANSI B16.5 RF, and forged steel gate valves in 800 class to BS 5352 with socket weld or threaded ends.\n\nAll gate valves are tested to API 598.',
    specs: `## Gate Valve 150 / 300 # | /images/image_2023-10-23_210007279.png
Body: ASTM A216 Gr. WCB / SS 304 / SS 316
Bonnet: ASTM A216 Gr. WCB / SS 304 / SS 316
Manufacturing Std: API 600
Testing & Inspection Std: API 598
Face to Face: As per ANSI B16.34
Shell Wall Thickness: ANSI B16.34
End Connections: Flanged as per ANSI B16.5 RF
Class Rating: 150 / 300
## Gate Valve 800 # | ${P}gate-valve-2.png
Body: ASTM A105 / ASTM A182 Gr. F304 / F316
Bonnet: ASTM A105 / ASTM A182 Gr. F304 / F316
Manufacturing Std: BS 5352
Testing & Inspection Std: API 598
End Connections: Socket Weld / Threaded to ANSI B16.11
Seat Ring: AISI 304 / AISI 316 / 13% Cr. SS
Class Rating: 800`,
  },
  {
    name: 'Globe Valves', category: 'manual', image: `${P}globe-valves-1.png`,
    summary: 'Globe valves for throttling and flow regulation, in 150 / 300 # flanged, DIN ND-40 and 800 # forged steel designs.',
    description: 'Three globe valve designs: cast globe valves in 150 / 300 class flanged to ANSI B16.5 RF, ND-40 globe valves flanged to DIN 2545, and forged steel globe valves in 800 class with socket weld or threaded ends.\n\nManufactured to BS 1873 (cast) and BS 5352 (forged), tested to API 598.',
    specs: `## Globe Valve 150 / 300 # | ${P}globe-valves-1.png
Body: ASTM A216 Gr. WCB / SS 304 / SS 316
Bonnet: ASTM A216 Gr. WCB / SS 304 / SS 316
Manufacturing Std: BS 1873
Testing & Inspection Std: API 598
Face to Face: ANSI B16.10
Shell Wall Thickness: ANSI B16.34
End Connections: Flanged as per ANSI B16.5 RF
Class Rating: 150 / 300
## Globe Valve ND-40 | ${P}globe-valves-2.png
Body: ASTM A216 Gr. WCB / SS 304 / SS 316
Bonnet: ASTM A216 Gr. WCB / SS 304 / SS 316
Manufacturing Std: BS 1873
Testing & Inspection Std: API 598
Face to Face: As per DIN ND-40
Shell Wall Thickness: ANSI B16.34
End Connections: Flanged as per DIN 2545
Class Rating: ND-40
## Forged Steel Globe Valve 800 # | ${P}globe-valves-3.png
Body: ASTM A105 / ASTM A182 Gr. F304 / F316
Bonnet: ASTM A105 / ASTM A182 Gr. F304 / F316
Manufacturing Std: BS 5352
Testing & Inspection Std: API 598
End Connections: Socket Weld / Threaded to ANSI B16.11
Seat Ring: AISI 304 / AISI 316 / 13% Cr. SS
Class Rating: 800`,
  },
  {
    name: 'Non Return Valve', category: 'manual', image: `${P}non-return-valve-1.png`,
    summary: 'Check valves that stop reverse flow: swing check, dual plate, wafer and disc check designs from 15 mm to 600 mm.',
    description: 'Four non-return (check) valve designs: swing check valves, dual plate check valves (40 to 600 mm), wafer check valves (25 to 600 mm) and compact disc check valves (15 to 100 mm, up to 42 bar and 300°C).',
    specs: `## Swing Check Valve | ${P}non-return-valve-1.png
Body: CI / CS / SS 304 / 316
Disc: SS 410 / SS 304 / 316
Cover: CS / SS 304 / 316
Seat Ring: SS 410 / SS 304 / 316
Hinge: SG Iron / SS 304 / 316
Disc Nut: Carbon Steel
Hinge Pin: SS AISI 410
Gasket: Graphite
Cover Stud & Nut: Carbon Steel
## Dual Plate Check Valve | ${P}non-return-valve-2.png
Body: Cast Iron / WCB / CF8 / CF8M
Disc: Cast Iron / WCB / CF8 / CF8M
Hinge Pin: AISI 304 / AISI 316
Spring: S. Steel
Seal: Nitrile / EPDM
End Connections: Wafer type to suit ANSI B16.1
Pressure Test: Body 16 kg/cm², Seat 11 kg/cm² (Hydro)
Size: 40 mm to 600 mm
## Wafer Check Valve | ${P}non-return-valve-3.png
Body: MS / WCB / SS 304 / SS 316
Disc: MS / WCB / SS 304 / SS 316
Pin: AISI 304
Ring: Nitrile
End Connections: Wafer Type
Pressure Test: Body 16 kg/cm², Seat 11 kg/cm² (Hydro)
Size: 25 mm to 600 mm
## Disc Check Valve | ${P}non-return-valve-4.png
Body: SS 304 / SS 316
Disc: SS 304 / SS 316
Spring: AISI 304 / 316
Spring Support: AISI 304 / 316
Pressure Test: Body 77 kg/cm²
Max Operating Pressure: 42 bar
Max Operating Temperature: 300°C
Size: 15 mm to 100 mm`,
  },
  {
    name: 'Butterfly Valve', category: 'manual', image: `${P}butterfly-valve-1.png`,
    summary: 'Wafer butterfly valves from 40 mm to 2000 mm: centric disc rubber lined and replaceable-seal spherical disc designs.',
    description: 'Centric disc butterfly valves with a single-piece rubber lined body (nitrile, EPDM or Viton seat), and replaceable-seal spherical disc butterfly valves in double or triple offset design with PTFE, GFT or metal-to-metal seats.\n\nHand lever operation for smaller sizes and worm gear boxes up to 2000 mm.',
    specs: `## Centric Disc Butterfly Valve | ${P}butterfly-valve-1.png
Body: Cast Iron / Cast Steel / SS 304 / SS 316
Disc: CF8 / CF8M / S.G. Iron / Teflon Coated
Seat: Nitrile / EPDM / Viton (Replaceable Seal)
Shaft: AISI 410 / CF8 / CF8M
Valve Type: Centric disc, single piece rubber lined
Body Type: Short Wafer (sandwiched between flanges)
Seat Type: Integrally moulded with body
End Connection: Wafer Sandwiched (Lug type on request)
Pressure Rating: PN 10 / PN 16 (on request)
Operating Temperature: -25°C to 130°C (depending on MOC)
Seat Leakage: Tight shut off
Operation: Hand lever from 40 mm to 350 mm; worm gear box from 40 mm to 2000 mm
## Replaceable Seal Spherical Disc Butterfly Valve | ${P}butterfly-valve-2.png
Body: Cast Steel / SS 304 / SS 316
Disc: Cast Steel / CF8 / CF8M
Seat: Replaceable PTFE (GFT / metal to metal available)
Shaft: AISI 304 / 316
Valve Type: Double Offset / Triple Offset
End Connection: Wafer Sandwiched (Lug type / Double Flanged on request)
Seat Leakage: Tight shut off
Operation: Hand lever from 40 mm to 200 mm; worm gear box from 200 mm to 2000 mm`,
  },
  {
    name: 'Strainers', category: 'manual', image: `${P}strainers-1.png`,
    summary: 'Y type and fabricated bucket type strainers with SS 304 / 316 screens to protect pumps and valves.',
    description: 'Y type strainers and fabricated bucket type strainers in cast iron, WCB, CF8 or CF8M with stainless steel screens, flanged to ANSI B16.5. Bucket strainers are available from 25 mm to 600 mm.',
    specs: `## Y Type Strainer | ${P}strainers-1.png
Body: Cast Iron / WCB / CF8 / CF8M
Cover: Cast Iron / WCB / CF8 / CF8M
Screen: SS 304 / SS 316
Face to Face: As per DIN ND40 / ANSI B16.10
End Connection: Flanged as per ANSI B16.5
Shell Thickness: ANSI B16.34
## Bucket Type Strainer (Fabricated) | ${P}strainers-2.png
Body: Cast Iron / WCB / CF8 / CF8M
Cover: Cast Iron / WCB / CF8 / CF8M
Screen: SS 304 / SS 316
Face to Face: As per DIN ND40 / ANSI B16.10
End Connection: Flanged as per ANSI B16.5
Shell Thickness: ANSI B16.34
Size: 25 mm to 600 mm`,
  },
  {
    name: 'Tube Glass', category: 'manual', image: `${P}tube-glass-1.png`,
    summary: 'Full view and double window sight glasses with toughened glass for visual flow monitoring in pipelines.',
    description: 'Full view tube glass with toughened borosilicate glass and PTFE seats (15 mm to 200 mm), and double window tube glass with toughened glass in CS, CF8 or CF8M bodies.',
    specs: `## Full View Tube Glass | ${P}tube-glass-1.png
Body: MS / SS 304 / SS 316
Glass: Toughened Borosil
Seat: PTFE
Ends: Flanged to BS 10 Table "F" / ANSI B16.5 RF (150#)
Size Range: 15 mm to 200 mm
## Double Window Tube Glass | ${P}tube-glass-2.png
Body: CS / CF8 / CF8M
Glass: Toughened Glass
End Connections: Flanged Ends (ASA 150 #)`,
  },
  {
    name: 'Piston Valve', category: 'manual', image: '/images/image_2023-10-23_210007279.png',
    summary: 'Gland glass piston valve from 15 mm to 400 mm with Class VI leakage, for steam, water, oil and chemicals.',
    description: 'Cast steel piston valve with a gland glass design and Class VI seat leakage, flanged to ASME B16.5 150#. Suitable for steam, water, oil and chemical service in sizes from 15 mm to 400 mm.',
    specs: `## Technical Specification
Size: 15 mm to 400 mm
Type: Gland Glass
Body: ASTM A216 Gr. WCB
Bonnet: ASTM A216 Gr. WCB
Leakage Class: Class VI
Pressure: Body 30 kg/cm², Seat 21 kg/cm²
End Connection: ASME B16.5 150#
Media: Steam, Water, Oil & Chemical`,
  },
  {
    name: 'Pharma Valve', category: 'manual', image: `${P}pharma-valve-1.png`,
    summary: 'Stainless steel pharma butterfly valve with food-grade silicone seat, 100 mm to 300 mm, up to 200°C.',
    description: 'Hygienic butterfly valve for pharmaceutical, food and dairy lines, with SS 304 / 316 / 316L body and disc and a food-grade silicone seat. Wafer sandwich ends, hand lever operated.',
    specs: `## Pharma Butterfly Valve
Body: SS 304 / SS 316 / SS 316L
Disc: SS 304 / SS 316 / SS 316L
Seat: Food Grade Silicone
Pressure: Up to 3 kg/cm² / 7 kg/cm²
Temperature: 200°C max
End: Wafer Sandwich
Operation: Hand Lever
Size: 100 mm to 300 mm (above on request)`,
  },
  {
    name: 'Other Valves', category: 'manual', image: `${P}other-valves-1.png`,
    summary: 'Flanged end balancing valves, ball type foot valves and metallic foot valves for water and utility systems.',
    description: 'Double regulating balancing valves with built-in pressure drop and flow measurement for chilled, hot and condenser water, plus ball type and metallic foot valves for pump suction lines.',
    specs: `## Flanged End Balancing Valve | ${P}other-valves-1.png
Type: Double Regulating Valve
Features: Built-in pressure drop & flow measurement
Duty: Chilled Water / Hot Water / Condenser Water
Pressure Rating: PN 10
Body: Cast Iron IS 210 FG 220 (min)
Bonnet: SG Iron IS 1865 Gr 400/12
Operation: Handwheel
End Connection: Double Flanged
Seat: Nitrile
Shaft: AISI 410
Internal Fasteners: AISI 304
Handwheel: Up to 125 mm polyamide (least count 0.1 mm); 150 mm and above cast iron
Seat Test Pressure: 11 kg/cm²
Body Test Pressure: 18 kg/cm²
Flange Drilling: As per IS 6392, Table 17
## Ball Type Foot Valve | ${P}other-valves-2.png
Body: Cast Iron
Ball: Synthetic Rubber Coated
Fastener: Rubber Steel
End Connection: Flanged to ANSI B16.5
Pressure Rating: PN 10
Temperature: 80°C
Size: 40 mm to 350 mm
## Metallic Foot Valve | ${P}other-valves-3.png
Body: Cast Iron
Valve: Gun Metal
Seal: Gun Metal
Cover: Cast Iron
Net: Cast Iron
Packing: Rubber
Perforated Net: M.S.
Size: 50 mm to 300 mm`,
  },
  {
    name: 'Actuator Butterfly Valve', category: 'automation', image: `${P}actuator-butterfly-valve-1.webp`,
    summary: 'Wafer butterfly valve with rack and pinion pneumatic actuator, single or double acting, ISO 5211 / NAMUR.',
    description: 'Butterfly valve fitted with a rack and pinion pneumatic actuator in single acting (spring return) or double acting configuration. ISO 5211 mounting and NAMUR pneumatic connection make it easy to add solenoid valves and limit switches.',
    specs: `## Actuator
Type: Rack and Pinion
Actuation: Double Acting / Single Acting
Mounting Std: ISO 5211
Pneumatic Connection: NAMUR Standard
## Valve
Body: Cast Iron / WCB / SS 304 / SS 316
Disc: S.G. Iron / CF8 / CF8M
Seat: EPDM / Nitrile
Shaft: AISI 410 / CF8 / CF8M
Seat Type: Integrally moulded with the body
End Connection: Wafer Sandwiched (Lug type on request)
Pressure Rating: PN 10 / PN 16
Operating Temperature: -25°C to 130°C (depending on MOC)`,
  },
  {
    name: 'Actuator Spherical Disc Valve', category: 'automation', image: `${P}actuator-spherical-disc-valve-1.png`,
    summary: 'Spherical disc valve with rack and pinion actuator and replaceable PTFE seat (GFT or metal-to-metal available).',
    description: 'Wafer sandwich spherical disc valve with a replaceable PTFE seat, operated by a rack and pinion pneumatic actuator in single or double acting configuration. GFT and metal-to-metal seats are available for demanding service.',
    specs: `## Actuator
Type: Rack and Pinion
Actuation: Double Acting / Single Acting
Mounting Std: ISO 5211
Pneumatic Connection: NAMUR Standard
## Valve
Body: WCB / SS 304 / SS 316
Disc: Cast Steel / CF8 / CF8M
Seat: Replaceable PTFE (GFT / metal to metal available)
Shaft: AISI 304 / 316
End Connection: Wafer Sandwiched`,
  },
  {
    name: 'Electrical Motorized Valves', category: 'automation', image: `${P}electrical-motorized-valves-1.png`,
    summary: 'Ball and butterfly valves with electric actuators: 30 to 200 Nm torque, IP 67 enclosure, ISO 5211 mounting.',
    description: 'Electric actuator operated ball valves and butterfly valves for automation where compressed air is not available. The weatherproof IP 67 actuator has a manual override, continuous position indicator, adjustable mechanical stoppers, self-locking worm gearing, space heater and built-in motor thermal protection.',
    specs: `## Electric Actuator | ${P}electrical-motorized-valves-1.png
Torque Range: 30 to 200 Nm
Enclosure: Aluminium alloy, weatherproof IP 67
Duty Cycle: S2 (15 to 30 min) ON/OFF, S4 (300 to 1200 starts/hr)
Stroke: 0° to 90° (optional 0° to 270°)
Power Supply: 24V AC/DC or 1Ph 110/220V AC 50/60 Hz
Motor: Squirrel cage induction motor, insulation class F
Limit Switch: 1 x SPDT (220V AC, 10 A) each for open / close
Auxiliary Limit Switch: 1 x SPDT (220V AC, 10 A) each for open / close
Space Heater: 7 to 10 W (110/220V AC)
Motor Thermal Protector: Built-in, open 120°C ±5°C, close 85°C ±15°C
Manual Operation: Wrench type mechanical manual override
Position Indicator: Continuous mechanical
Mechanical Stopper: 2 x external adjustable bolts ±5°
Self Locking: Worm and worm gear
Cable Gland: 2 x M18
Mounting Base: ISO 5211
Output Drive: Double square female shaft
Surface Protection: Epoxy dry powder
Ambient Temperature: -20°C to +70°C
Humidity: Max 90% RH
Vibration: XYZ 10g, 0.2 to 34 Hz, 30 minutes
## Motorized Ball Valve
Body: ASTM A216 Gr. WCB / ASTM A351 Gr. CF8 / CF8M / CF3M
Ball: SS 304 / SS 316 / SS 316L
Seal & Seating: PTFE
Stem: SS 410 / SS 304 / SS 316
Gland Packing: PTFE
Gland: SS 410 / SS 304 / SS 316
Class: ASA 150 / ASA 300 #
## Motorized Butterfly Valve | ${P}electrical-motorized-valves-2.png
Body: Cast Iron / Cast Steel / SS 304 / SS 316
Disc: CF8 / CF8M / S.G. Iron / Teflon Coated
Seat: Nitrile / EPDM / Viton (Replaceable Seal)
Shaft: AISI 410 / CF8 / CF8M
Valve Type: Centric disc, single piece rubber lined
Body Type: Short Wafer (sandwiched between flanges)
End Connection: Wafer Sandwiched (Lug type on request)
Pressure Rating: PN 10 / PN 16 (on request)
Operating Temperature: -25°C to 130°C (depending on MOC)
Seat Leakage: Tight shut off`,
  },
  {
    name: 'Control Valve', category: 'automation', image: `${P}control-valve-1.png`,
    summary: 'Pneumatic diaphragm control valve, 25 mm to 200 mm, for air, water, gas, steam and thermic fluid up to 450°C.',
    description: 'Globe pattern control valve with a heavy duty spring return pneumatic diaphragm actuator, air to open or air to close. Linear, equal percentage or quick opening trims, with a standard bonnet up to 220°C or an extended finned bonnet up to 450°C.\n\nMetal-to-metal seating to ANSI B16.104 Class IV; soft seating for Class V and VI on request. Electric actuators also available.',
    specs: `## Actuator
Actuator: Diaphragm, multi spring type. Air to open / air to close standard. Electric actuators on request
Bonnet: Standard up to 220°C; extended with fins up to 450°C
Internals: SS 304 / SS 316
Gland Packing: Teflon / Grafoil
Trim Design: Linear / Equal Percentage / On-Off (quick opening)
## Valve
Actuator Type: Spring return, heavy duty pneumatic diaphragm
Type: Normally Closed / Normally Open
Body: WCB / SS 304 / SS 316
Diaphragm Cover: MS Sheet Metal
Working Pressure: 150 #
Working Temperature: 220°C / 450°C
Seat: Metal to metal and soft seated
Application: Air / Water / Gas / Steam / Thermic Fluid Oil
Size: 25 mm to 200 mm
Leakage: ANSI B16.104 Class IV for metal to metal seating (Class V / VI with soft seating on request)
Pressure Rating: ANSI B16.5 Class 150 [300#]
End Connection: Flanged ANSI B16.5 Class 150 [300#]`,
  },
  {
    name: 'Angle Type Control Valve', category: 'automation', image: `${P}angle-type-control-valve-1.png`,
    summary: 'Stainless steel pneumatic angle seat valve with PTFE soft seat for air, water, oil, steam and chemicals up to 180°C.',
    description: 'Compact angle type control valve in CF8 / CF8M stainless steel with a PTFE soft seat and self-compensating spring loaded PTFE packing. Operated by compressed air at 3.5 to 7 bar.',
    specs: `## Technical Specification
Body: ASTM A351 Gr. CF8 / CF8M
Stem Packing: PTFE up to 180°C, self-compensating (spring loaded)
Trim / Spindle / Seat: Stainless steel 304 / 316 / 316L, soft seat (PTFE)
Gland Packing: Teflon 'V' Seals
Temperature Range: -10°C to 180°C
Media: Air, Water, Oil, Steam & Chemical
Actuator Operating Pressure: 3.5 to 7 bar
Test Pressure: 16 bar maximum (body)`,
  },
  {
    name: 'Pneumatic Actuator Pharma Butterfly Valve', category: 'automation', image: `${P}pneumatic-actuator-pharma-butterfly-valve-1.webp`,
    summary: 'Hygienic SS pharma butterfly valve with food-grade silicone seat and rack and pinion pneumatic actuator.',
    description: 'Pharma butterfly valve in SS 304 / 316 / 316L with a food-grade silicone seat, automated with a single or double acting rack and pinion pneumatic actuator for hygienic process lines.',
    specs: `## Actuator
Type: Rack and Pinion
Actuation: Double Acting / Single Acting
Mounting Std: ISO 5211
Pneumatic Connection: NAMUR Standard
## Valve
Body: SS 304 / SS 316 / SS 316L
Disc: SS 304 / SS 316 / SS 316L
Seat: Food Grade Silicone
Pressure: Up to 3 kg/cm² / 7 kg/cm²
Temperature: 200°C max
End: Wafer Sandwich
Size: 100 mm to 300 mm (above on request)`,
  },
];

// Earlier seed values; startup backfill may replace a field that still holds one of these.
export const OLD_SEED = {
  specs: [`Body: ASTM A216 Gr. WCB / A351 Gr. CF8 / CF8M / CF3M
Ball: SS 304 / SS 316 / SS 316L
Seat & seal: PTFE
Stem: SS 410 / SS 304 / SS 316
Gland packing: PTFE
Class: ASA 150 / ASA 300 #
Lever: MS zinc plated / stainless steel
Design & mfg.: ISO 17292 / BS 5351 / ASME B16.34
Testing: API 598 / BS 6755
Face to face: ASME B16.10
End connections: ASME B16.5 flanged; BSP / BSPT / NPT / socket weld (threaded type)
On request: Fire-safe design, extended spindle, anti-static stem, GFT / CFT seats`],
};
