(function(){
 // ═══════════════════════════════════════════════════════════
 // DATA
 // ═══════════════════════════════════════════════════════════

 const VOLUME_TABLES = {
 novice: {
 hypertrophy: { chest:[6,10,14], back_lat:[8,12,18], back_upper:[8,12,16], shoulders:[6,10,16], quads:[6,12,18], hamstrings:[6,10,14], glutes:[6,10,14], biceps:[4,8,12], triceps:[4,8,12], calves:[4,8,12], abs:[4,8,12], traps:[4,8,10], forearms:[4,6,10] },
 strength: { chest:[4,7,12], back_lat:[5,9,14], back_upper:[5,9,12], shoulders:[4,7,12], quads:[5,9,14], hamstrings:[4,7,12], glutes:[4,7,12], biceps:[3,5,9], triceps:[3,5,9], calves:[3,5,9], abs:[3,5,9], traps:[3,5,8], forearms:[3,4,8] },
 both: { chest:[5,9,14], back_lat:[7,11,16], back_upper:[7,11,14], shoulders:[5,9,14], quads:[6,10,16], hamstrings:[5,9,14], glutes:[5,9,14], biceps:[3,7,11], triceps:[3,7,11], calves:[3,7,11], abs:[3,7,11], traps:[3,6,10], forearms:[3,5,9] }
 },
 intermediate: {
 hypertrophy: { chest:[8,14,20], back_lat:[10,16,22], back_upper:[10,15,20], shoulders:[8,14,20], quads:[8,14,22], hamstrings:[8,12,18], glutes:[8,12,18], biceps:[6,12,16], triceps:[6,12,16], calves:[6,10,16], abs:[6,10,16], traps:[6,10,14], forearms:[6,8,14] },
 strength: { chest:[5,10,16], back_lat:[7,12,18], back_upper:[7,12,16], shoulders:[5,10,16], quads:[6,12,18], hamstrings:[5,10,16], glutes:[5,10,16], biceps:[4,8,13], triceps:[4,8,13], calves:[4,8,13], abs:[4,8,13], traps:[4,8,11], forearms:[4,6,11] },
 both: { chest:[7,12,18], back_lat:[9,14,20], back_upper:[9,13,18], shoulders:[7,12,18], quads:[7,13,20], hamstrings:[7,11,17], glutes:[7,11,17], biceps:[5,10,14], triceps:[5,10,14], calves:[5,9,14], abs:[5,9,14], traps:[5,9,12], forearms:[5,7,12] }
 },
 advanced: {
 hypertrophy: { chest:[10,16,22], back_lat:[12,18,26], back_upper:[12,18,24], shoulders:[10,16,24], quads:[10,16,24], hamstrings:[10,14,22], glutes:[10,14,22], biceps:[8,14,20], triceps:[8,14,20], calves:[8,12,18], abs:[8,12,18], traps:[8,12,16], forearms:[8,10,16] },
 strength: { chest:[6,12,18], back_lat:[8,14,20], back_upper:[8,14,18], shoulders:[6,12,18], quads:[7,14,20], hamstrings:[6,12,18], glutes:[6,12,18], biceps:[5,10,15], triceps:[5,10,15], calves:[5,9,15], abs:[5,9,15], traps:[5,9,13], forearms:[5,7,13] },
 both: { chest:[8,14,20], back_lat:[10,16,22], back_upper:[10,16,20], shoulders:[8,14,20], quads:[9,15,22], hamstrings:[8,13,20], glutes:[8,13,20], biceps:[7,12,18], triceps:[7,12,18], calves:[7,11,17], abs:[7,11,17], traps:[7,11,15], forearms:[7,9,15] }
 }
 };

 const MUSCLE_GROUPS = [
 {id:'chest', name:'Chest', volId:'chest'},
 {id:'back', name:'Back (Lats)', volId:'back_lat'},
 {id:'back_upper', name:'Back (Upper)', volId:'back_upper'},
 {id:'shoulders', name:'Shoulders', volId:'shoulders'},
 {id:'quads', name:'Quads', volId:'quads'},
 {id:'hamstrings', name:'Hamstrings', volId:'hamstrings'},
 {id:'glutes', name:'Glutes', volId:'glutes'},
 {id:'biceps', name:'Biceps', volId:'biceps'},
 {id:'triceps', name:'Triceps', volId:'triceps'},
 {id:'calves', name:'Calves', volId:'calves'},
 {id:'abs', name:'Abs / Core', volId:'abs'},
 {id:'traps', name:'Traps', volId:'traps'},
 {id:'forearms', name:'Forearms', volId:'forearms'}
 ];

 const MUSCLE_VOL_MAP = {
 chest:'chest', back:'back_lat', back_upper:'back_upper', shoulders:'shoulders',
 quads:'quads', hamstrings:'hamstrings', glutes:'glutes', biceps:'biceps',
 triceps:'triceps', calves:'calves', abs:'abs', traps:'traps', forearms:'forearms'
 };

 // ═══════════════════════════════════════════════════════════
 // EXERCISE METADATA (all exercises from SPLITS + extras)
 // ═══════════════════════════════════════════════════════════

 const EXERCISE_META = {
 "Barbell Squat":{type:"compound",fatigue:"high",jointRisk:["knee","spine","hip"],inc:2.5,repRange:[6,12],subs:["Front Squat","Leg Press","Goblet Squat","Belt Squat","Hack Squat"]},
 "Bench Press":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","elbow"],inc:2.5,repRange:[6,12],subs:["Dumbbell Bench Press","Machine Chest Press","Floor Press","Incline Press"]},
 "Barbell Row":{type:"compound",fatigue:"moderate",jointRisk:["spine","shoulder"],inc:2.5,repRange:[6,12],subs:["Chest-Supported Row","Seated Cable Row","T-Bar Row","Dumbbell Row"]},
 "Leg Curl":{type:"isolation",fatigue:"low",jointRisk:["knee"],inc:2.5,repRange:[8,15],subs:["RDL","Nordic Curl","Kneeling Leg Curl","Good Morning"]},
 "Leg Curls":{type:"isolation",fatigue:"low",jointRisk:["knee"],inc:2.5,repRange:[8,15],subs:["RDL","Nordic Curl","Kneeling Leg Curl","Good Morning"]},
 "Lateral Raise":{type:"isolation",fatigue:"low",jointRisk:["shoulder"],inc:1,repRange:[10,20],subs:["Cable Lateral Raise","Lean-Away Lateral Raise","DB Upright Row"]},
 "Lateral Raises":{type:"isolation",fatigue:"low",jointRisk:["shoulder"],inc:1,repRange:[10,20],subs:["Cable Lateral Raise","Lean-Away Lateral Raise","DB Upright Row"]},
 "Triceps Pushdown":{type:"isolation",fatigue:"low",jointRisk:["elbow"],inc:2.5,repRange:[8,15],subs:["Overhead Triceps Ext","JM Press","Close-Grip Bench","Skull Crusher"]},
 "Deadlift Variation":{type:"compound",fatigue:"high",jointRisk:["spine","hip"],inc:2.5,repRange:[4,8],subs:["Trap Bar Deadlift","RDL","Good Morning","Hyperextension"]},
 "Overhead Press":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","spine"],inc:2.5,repRange:[5,10],subs:["Seated DB Press","Machine Shoulder Press","Incline Press","Lateral Raise"]},
 "Pull-Up":{type:"compound",fatigue:"high",jointRisk:["shoulder","elbow"],inc:-1,repRange:[6,12],subs:["Lat Pulldown","Cable Pullover","Inverted Row","Assisted Pull-Up"]},
 "Leg Extension":{type:"isolation",fatigue:"low",jointRisk:["knee"],inc:2.5,repRange:[10,15],subs:["Bulgarian Split Squat","Sissy Squat","Step-Up","Leg Press (high feet)"]},
 "Leg Extensions":{type:"isolation",fatigue:"low",jointRisk:["knee"],inc:2.5,repRange:[10,15],subs:["Bulgarian Split Squat","Sissy Squat","Step-Up","Leg Press (high feet)"]},
 "Bicep Curl":{type:"isolation",fatigue:"low",jointRisk:["elbow"],inc:1,repRange:[10,15],subs:["Incline DB Curl","Preacher Curl","Cable Curl","Hammer Curl"]},
 "Calf Raise":{type:"isolation",fatigue:"low",jointRisk:["ankle"],inc:5,repRange:[10,20],subs:["Seated Calf Raise","Leg Press Calf Raise","Donkey Calf Raise","Single-Leg Calf Raise"]},
 "Calf Raises":{type:"isolation",fatigue:"low",jointRisk:["ankle"],inc:5,repRange:[10,20],subs:["Seated Calf Raise","Leg Press Calf Raise","Donkey Calf Raise","Single-Leg Calf Raise"]},
 "Front Squat or Lunge":{type:"compound",fatigue:"high",jointRisk:["knee","spine","hip"],inc:2.5,repRange:[6,12],subs:["Leg Press","Bulgarian Split Squat","Goblet Squat","Hack Squat"]},
 "Incline Press":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","elbow"],inc:2.5,repRange:[6,12],subs:["Dumbbell Incline Press","Machine Incline Press","Flat Dumbbell Press","Floor Press"]},
 "Incline Chest Press":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","elbow"],inc:2.5,repRange:[6,12],subs:["Dumbbell Incline Press","Machine Incline Press","Flat Dumbbell Press","Floor Press"]},
 "Lat Pulldown":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","elbow"],inc:2.5,repRange:[6,12],subs:["Pull-Up","Cable Pullover","Inverted Row","Straight-Arm Pulldown"]},
 "RDL":{type:"compound",fatigue:"high",jointRisk:["spine","hip"],inc:2.5,repRange:[6,12],subs:["Good Morning","Hyperextension","Kneeling Leg Curl","Trap Bar Deadlift"]},
 "Triceps Overhead Ext":{type:"isolation",fatigue:"low",jointRisk:["elbow","shoulder"],inc:1,repRange:[8,15],subs:["Triceps Pushdown","Close-Grip Bench","JM Press","Skull Crusher"]},
 "Triceps Overhead Extensions":{type:"isolation",fatigue:"low",jointRisk:["elbow","shoulder"],inc:1,repRange:[8,15],subs:["Triceps Pushdown","Close-Grip Bench","JM Press","Skull Crusher"]},
 "Machine Chest Flies":{type:"isolation",fatigue:"low",jointRisk:["shoulder"],inc:2.5,repRange:[8,15],subs:["Dumbbell Flies","Cable Flies","Pec Deck","Push-Up"]},
 "T-Bar Row":{type:"compound",fatigue:"moderate",jointRisk:["spine","shoulder"],inc:2.5,repRange:[6,12],subs:["Chest-Supported Row","Seated Cable Row","Dumbbell Row","Meadows Row"]},
 "Kelso Shrugs":{type:"isolation",fatigue:"low",jointRisk:["trap"],inc:5,repRange:[8,15],subs:["Dumbbell Shrugs","Barbell Shrugs","Farmers Walk","Face Pull"]},
 "Shoulder Press":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","spine"],inc:2.5,repRange:[6,12],subs:["Seated DB Press","Machine Shoulder Press","Arnold Press","Lateral Raise"]},
 "Rear Delt Flies":{type:"isolation",fatigue:"low",jointRisk:["shoulder"],inc:1,repRange:[10,20],subs:["Face Pull","Reverse Pec Deck","Bent-Over Cable Rear Delt","Wide Row"]},
 "Preacher Curls":{type:"isolation",fatigue:"low",jointRisk:["elbow"],inc:1,repRange:[8,15],subs:["Standing DB Curl","Cable Curl","Incline Curl","Hammer Curl"]},
 "Preacher Curl":{type:"isolation",fatigue:"low",jointRisk:["elbow"],inc:1,repRange:[8,15],subs:["Standing DB Curl","Cable Curl","Incline Curl","Hammer Curl"]},
 "Adductors (Machine)":{type:"isolation",fatigue:"low",jointRisk:["hip"],inc:2.5,repRange:[10,20],subs:["Cable Adduction","Side-Lying Leg Raise","Cossack Squat","Bulgarian Split Squat"]},
 "Abductors (Machine)":{type:"isolation",fatigue:"low",jointRisk:["hip"],inc:2.5,repRange:[10,20],subs:["Band Lateral Walk","Clam Shell","Side-Lying Leg Raise","Cable Abduction"]},
 "Hip Thrust":{type:"compound",fatigue:"moderate",jointRisk:["hip","spine"],inc:2.5,repRange:[6,15],subs:["Glute Bridge","Cable Pull-Through","Bulgarian Split Squat","KAS Glute Bridge"]},
 "Seated Row":{type:"compound",fatigue:"moderate",jointRisk:["shoulder","spine"],inc:2.5,repRange:[6,12],subs:["Chest-Supported Row","Cable Row","Dumbbell Row","Inverted Row"]},
 "Vertical Shrugs":{type:"isolation",fatigue:"low",jointRisk:["trap"],inc:5,repRange:[8,15],subs:["Barbell Shrugs","Dumbbell Shrugs","Farmers Walk","Face Pull"]},
 "Hammer Curls":{type:"isolation",fatigue:"low",jointRisk:["elbow"],inc:1,repRange:[8,15],subs:["Standing DB Curl","Cable Curl","Reverse Curl","Incline Curl"]},
 "Forearm Ext/Flex":{type:"isolation",fatigue:"low",jointRisk:["wrist"],inc:1,repRange:[10,20],subs:["Wrist Curl","Reverse Wrist Curl","Farmers Walk","Plate Pinch"]}
 };

 function getMeta(exName){
 return EXERCISE_META[exName] || {type:"compound",fatigue:"moderate",jointRisk:[],inc:2.5,repRange:[6,12],subs:[]};
 }

 // ═══════════════════════════════════════════════════════════
 // RPE → %1RM (compute from Epley: % = 100/(1+(reps+RIR)/30))
 // ═══════════════════════════════════════════════════════════

 function rpePct(reps, rpe){
 if(rpe < 6 || rpe > 10) return null;
 const rir = 10 - rpe;
 const effReps = reps + rir;
 return 100 / (1 + effReps / 30);
 }

 function estimate1RM(weight, reps, rpe){
 if(!weight || !reps || !rpe) return null;
 const pct = rpePct(reps, rpe);
 if(!pct) return null;
 return Math.round(weight / (pct / 100) * 10) / 10;
 }

 // ═══════════════════════════════════════════════════════════
 // SPLITS (mirrored from training_tool.html)
 // ═══════════════════════════════════════════════════════════

 const SPLITS = {
 fullbody_3: { name:'Full Body (3-Day)', daysPerWeek:3, matchDays:[2,3], days:[
 { name:'Session A (Squat Focus)', exercises:[{name:'Barbell Squat',sets:3,primary:'quads',secondary:['glutes','hamstrings']},{name:'Bench Press',sets:3,primary:'chest',secondary:['shoulders','triceps']},{name:'Barbell Row',sets:3,primary:'back',secondary:['biceps']},{name:'Leg Curl',sets:2,primary:'hamstrings',secondary:[]},{name:'Lateral Raise',sets:2,primary:'shoulders',secondary:[]},{name:'Triceps Pushdown',sets:2,primary:'triceps',secondary:[]}] },
 { name:'Session B (Hinge Focus)', exercises:[{name:'Deadlift Variation',sets:3,primary:'hamstrings',secondary:['glutes','back']},{name:'Overhead Press',sets:3,primary:'shoulders',secondary:['triceps']},{name:'Pull-Up',sets:3,primary:'back',secondary:['biceps']},{name:'Leg Extension',sets:2,primary:'quads',secondary:[]},{name:'Bicep Curl',sets:2,primary:'biceps',secondary:[]},{name:'Calf Raise',sets:2,primary:'calves',secondary:[]}] },
 { name:'Session C (Balanced)', exercises:[{name:'Front Squat or Lunge',sets:3,primary:'quads',secondary:['glutes']},{name:'Incline Press',sets:3,primary:'chest',secondary:['shoulders','triceps']},{name:'Lat Pulldown',sets:3,primary:'back',secondary:['biceps']},{name:'RDL',sets:2,primary:'hamstrings',secondary:['glutes','back']},{name:'Lateral Raise',sets:2,primary:'shoulders',secondary:[]},{name:'Triceps Overhead Ext',sets:2,primary:'triceps',secondary:[]}] }
 ]},
 upper_lower_4: { name:'Upper/Lower (4-Day)', daysPerWeek:4, matchDays:[4,5], days:[
 { name:'Upper 1 — Chest, Back, Delts, Arms', exercises:[{name:'Incline Chest Press',sets:3,primary:'chest',secondary:['shoulders','triceps']},{name:'Machine Chest Flies',sets:3,primary:'chest',secondary:[]},{name:'Lat Pulldown',sets:2,primary:'back',secondary:['biceps']},{name:'T-Bar Row',sets:2,primary:'back',secondary:['biceps']},{name:'Kelso Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Shoulder Press',sets:1,primary:'shoulders',secondary:['triceps']},{name:'Lateral Raises',sets:2,primary:'shoulders',secondary:[]},{name:'Rear Delt Flies',sets:1,primary:'shoulders',secondary:[]},{name:'Preacher Curls',sets:2,primary:'biceps',secondary:[]},{name:'Triceps Pushdown',sets:2,primary:'triceps',secondary:[]}] },
 { name:'Lower 1 — Quads, Hams, Glutes', exercises:[{name:'Leg Extensions',sets:3,primary:'quads',secondary:[]},{name:'Leg Curls',sets:2,primary:'hamstrings',secondary:[]},{name:'Adductors (Machine)',sets:2,primary:'quads',secondary:[]},{name:'Abductors (Machine)',sets:2,primary:'glutes',secondary:[]},{name:'Hip Thrust',sets:2,primary:'glutes',secondary:['hamstrings']},{name:'Calf Raises',sets:2,primary:'calves',secondary:[]}] },
 { name:'Upper 2 — Chest, Back, Delts, Arms', exercises:[{name:'Incline Chest Press',sets:2,primary:'chest',secondary:['shoulders','triceps']},{name:'Machine Chest Flies',sets:3,primary:'chest',secondary:[]},{name:'Lat Pulldown',sets:2,primary:'back',secondary:['biceps']},{name:'Seated Row',sets:2,primary:'back',secondary:['biceps']},{name:'Kelso Shrugs',sets:2,primary:'traps',secondary:[]},{name:'Vertical Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Lateral Raises',sets:2,primary:'shoulders',secondary:[]},{name:'Preacher Curls',sets:3,primary:'biceps',secondary:[]},{name:'Triceps Overhead Extensions',sets:3,primary:'triceps',secondary:[]}] },
 { name:'Lower 2 — Quads, Hams, Glutes', exercises:[{name:'Leg Extensions',sets:2,primary:'quads',secondary:[]},{name:'Leg Curls',sets:3,primary:'hamstrings',secondary:[]},{name:'Adductors (Machine)',sets:2,primary:'quads',secondary:[]},{name:'Abductors (Machine)',sets:2,primary:'glutes',secondary:[]},{name:'Hip Thrust',sets:2,primary:'glutes',secondary:['hamstrings']},{name:'Calf Raises',sets:2,primary:'calves',secondary:[]}] }
 ]},
 ppl_6: { name:'PPL (6-Day)', daysPerWeek:6, matchDays:[5,6], days:[
 { name:'Push — Chest, Front Delt, Triceps', exercises:[{name:'Incline Chest Press',sets:3,primary:'chest',secondary:['shoulders','triceps']},{name:'Machine Chest Flies',sets:3,primary:'chest',secondary:[]},{name:'Shoulder Press',sets:2,primary:'shoulders',secondary:['triceps']},{name:'Lateral Raises',sets:2,primary:'shoulders',secondary:[]},{name:'Triceps Pushdown',sets:2,primary:'triceps',secondary:[]},{name:'Triceps Overhead Extensions',sets:2,primary:'triceps',secondary:[]}] },
 { name:'Pull — Back, Rear Delt, Biceps', exercises:[{name:'Lat Pulldown',sets:2,primary:'back',secondary:['biceps']},{name:'Seated Row',sets:2,primary:'back',secondary:['biceps']},{name:'T-Bar Row',sets:2,primary:'back',secondary:['biceps']},{name:'Kelso Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Vertical Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Rear Delt Flies',sets:2,primary:'shoulders',secondary:[]},{name:'Preacher Curls',sets:3,primary:'biceps',secondary:[]},{name:'Forearm Ext/Flex',sets:1,primary:'forearms',secondary:[]}] },
 { name:'Legs — Quads, Hams, Glutes', exercises:[{name:'Leg Extensions',sets:2,primary:'quads',secondary:[]},{name:'Leg Curls',sets:2,primary:'hamstrings',secondary:[]},{name:'Adductors (Machine)',sets:2,primary:'quads',secondary:[]},{name:'Abductors (Machine)',sets:2,primary:'glutes',secondary:[]},{name:'Hip Thrust',sets:2,primary:'glutes',secondary:['hamstrings']},{name:'Calf Raises',sets:2,primary:'calves',secondary:[]}] }
 ]},
 torso_limbs_4: { name:'Torso/Limbs (4-Day)', daysPerWeek:4, matchDays:[4,5], days:[
 { name:'Torso — Chest, Back, Delts', exercises:[{name:'Incline Chest Press',sets:3,primary:'chest',secondary:['shoulders','triceps']},{name:'Machine Chest Flies',sets:3,primary:'chest',secondary:[]},{name:'Lat Pulldown',sets:2,primary:'back',secondary:['biceps']},{name:'Seated Row',sets:1,primary:'back',secondary:['biceps']},{name:'T-Bar Row',sets:2,primary:'back',secondary:['biceps']},{name:'Kelso Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Vertical Shrugs',sets:1,primary:'traps',secondary:[]},{name:'Shoulder Press',sets:1,primary:'shoulders',secondary:['triceps']},{name:'Lateral Raises',sets:2,primary:'shoulders',secondary:[]},{name:'Rear Delt Flies',sets:1,primary:'shoulders',secondary:[]}] },
 { name:'Limbs — Legs, Arms', exercises:[{name:'Leg Extensions',sets:3,primary:'quads',secondary:[]},{name:'Leg Curls',sets:3,primary:'hamstrings',secondary:[]},{name:'Adductors (Machine)',sets:2,primary:'quads',secondary:[]},{name:'Abductors (Machine)',sets:2,primary:'glutes',secondary:[]},{name:'Hip Thrust',sets:2,primary:'glutes',secondary:['hamstrings']},{name:'Calf Raises',sets:2,primary:'calves',secondary:[]},{name:'Preacher Curls',sets:2,primary:'biceps',secondary:[]},{name:'Hammer Curls',sets:2,primary:'biceps',secondary:['forearms']},{name:'Triceps Pushdown',sets:2,primary:'triceps',secondary:[]},{name:'Triceps Overhead Extensions',sets:2,primary:'triceps',secondary:[]}] }
 ]},
 arnold_3r: { name:'Arnold Split (3-Day Rotation)', daysPerWeek:6, matchDays:[5,6], days:[
 { name:'Day 1 — Chest & Back', exercises:[{name:'Incline Chest Press',sets:4,primary:'chest',secondary:['shoulders','triceps']},{name:'Machine Chest Flies',sets:3,primary:'chest',secondary:[]},{name:'Lat Pulldown',sets:3,primary:'back',secondary:['biceps']},{name:'Seated Row',sets:3,primary:'back',secondary:['biceps']},{name:'T-Bar Row',sets:2,primary:'back',secondary:['biceps']},{name:'Kelso Shrugs',sets:1,primary:'traps',secondary:[]}] },
 { name:'Day 2 — Legs', exercises:[{name:'Leg Extensions',sets:3,primary:'quads',secondary:[]},{name:'Leg Curls',sets:3,primary:'hamstrings',secondary:[]},{name:'Adductors (Machine)',sets:2,primary:'quads',secondary:[]},{name:'Abductors (Machine)',sets:2,primary:'glutes',secondary:[]},{name:'Hip Thrust',sets:3,primary:'glutes',secondary:['hamstrings']},{name:'Calf Raises',sets:3,primary:'calves',secondary:[]}] },
 { name:'Day 3 — Shoulders & Arms', exercises:[{name:'Shoulder Press',sets:3,primary:'shoulders',secondary:['triceps']},{name:'Lateral Raises',sets:3,primary:'shoulders',secondary:[]},{name:'Rear Delt Flies',sets:2,primary:'shoulders',secondary:[]},{name:'Preacher Curls',sets:3,primary:'biceps',secondary:[]},{name:'Hammer Curls',sets:2,primary:'biceps',secondary:['forearms']},{name:'Triceps Pushdown',sets:3,primary:'triceps',secondary:[]},{name:'Triceps Overhead Extensions',sets:2,primary:'triceps',secondary:[]}] }
 ]}
 };

 // Rest-day variants (mirrored from training_tool.html)
 (function(){
 const clone = (d) => JSON.parse(JSON.stringify(d));
 SPLITS.ppl_rest_ul_6 = { name:'PPL + Rest + UL (6-Day)', daysPerWeek:6, matchDays:[5,6], days:[
 clone(SPLITS.ppl_6.days[0]),
 clone(SPLITS.ppl_6.days[1]),
 clone(SPLITS.ppl_6.days[2]),
 { name:'Rest', restDay:true, exercises:[] },
 clone(SPLITS.upper_lower_4.days[0]),
 clone(SPLITS.upper_lower_4.days[1])
 ]};
 SPLITS.arnold_rest_4 = { name:'Arnold + Rest (4-Day)', daysPerWeek:4, matchDays:[4,5], days:[
 clone(SPLITS.arnold_3r.days[0]),
 clone(SPLITS.arnold_3r.days[1]),
 clone(SPLITS.arnold_3r.days[2]),
 { name:'Rest', restDay:true, exercises:[] }
 ]};
 })();

 // ═══════════════════════════════════════════════════════════
 // INJURY SUBSTITUTION MAP (joint → exercise lists)
 // ═══════════════════════════════════════════════════════════

 const INJURY_SUBS = {
 knee:["Leg Press","Bulgarian Split Squat","Step-Up","Leg Extensions","RDL","Seated Calf Raise"],
 shoulder:["Machine Press","Neutral-Grip DB Press","Cable Flies","Face Pull","Trap Raise"],
 spine:["Chest-Supported Row","Leg Press","Machine Press","Ab Wheel","Plank"],
 elbow:["Neutral-Grip DB Press","Overhead Triceps Ext","Incline Curl","Cable Curl","EZ Bar Work"],
 hip:["Band Lateral Walk","KAS Glute Bridge","Seated Adductor","Plank","Side Lying Leg Raise"],
 wrist:["DB Bench","EZ Bar Curls","Neutral Grip Pull-Up","Straps for Row","Forearm Wraps"],
 trap:["Face Pull","Rear Delt Flies","Neutral-Grip Row","Prone Trap Raise","Dead Hang"]
 };

 // ═══════════════════════════════════════════════════════════
 // STORAGE
 // ═══════════════════════════════════════════════════════════

 const TT_KEYS = ['mos_vol_targets','mos_split_profile','mos_program','mos_logs','mos_vol_inputs'];
 const LH_KEY = 'mos_load_history';
 const DT_KEY = 'mos_deload_tracker';
 const PF_KEY = 'mos_pain_flags';

 function lsGet(key, def){
 try{ const r = localStorage.getItem(key); return r ? JSON.parse(r) : def; }catch(e){ return def; }
 }
 function lsSet(key, val){ localStorage.setItem(key, JSON.stringify(val)); }

 function getLoadHistory(){
 return lsGet(LH_KEY, {});
 }
 function saveLoadHistory(h){
 // Prune entries older than 180 days
 const cutoff = new Date(Date.now() - 180*86400000).toISOString().split('T')[0];
 Object.keys(h).forEach(ex => {
 h[ex] = (h[ex] || []).filter(e => e.date >= cutoff);
 if(h[ex].length === 0) delete h[ex];
 });
 lsSet(LH_KEY, h);
 }

 function getDeloadTracker(){
 return lsGet(DT_KEY, { lastDeloadDate: null, trainingAge: 'intermediate', sessionCount: 0, consecutiveOvershoot: 0, totalSessions: 0, lastWeekRpes: [] });
 }

 function getPainFlags(){
 return lsGet(PF_KEY, {});
 }

 // ═══════════════════════════════════════════════════════════
 // ENGINE: e1RM estimation, load suggestion, safety
 // ═══════════════════════════════════════════════════════════

 function getBestE1RM(exName, history){
 const entries = history[exName];
 if(!entries || entries.length === 0) return null;
 // Take the highest e1RM from the last 60 days
 const cutoff = new Date(Date.now() - 60*86400000).toISOString().split('T')[0];
 const recent = entries.filter(e => e.date >= cutoff && e.e1RM > 0);
 if(recent.length === 0) return null;
 const best = recent.reduce((max, e) => e.e1RM > max ? e.e1RM : max, 0);
 return best;
 }

 function getLastSession(exName, history){
 const entries = history[exName];
 if(!entries || entries.length === 0) return null;
 const sorted = [...entries].sort((a,b) => b.date.localeCompare(a.date));
 return sorted[0];
 }

 function getTargetRepRange(goal, exerciseMeta, rpe){
 const meta = exerciseMeta || {repRange:[6,12]};
 if(goal === 'strength') return [3, 6];
 if(goal === 'hypertrophy') return meta.repRange || [6,12];
 return [5, 10]; // balanced
 }

 function getTargetRPE(goal, fatigue){
 if(goal === 'strength'){
 return {low:8, moderate:8, high:8.5};
 }
 if(goal === 'hypertrophy'){
 return {low:8, moderate:8, high:7.5};
 }
 return {low:8, moderate:8, high:8};
 }

 function suggestNextLoad(exName, goal, trainingAge, history){
 const meta = getMeta(exName);
 const bestE1RM = getBestE1RM(exName, history);
 const last = getLastSession(exName, history);
 const targetRPEmap = getTargetRPE(goal, meta.fatigue);
 const targetRPE = targetRPEmap[meta.fatigue] || 8;
 const repRange = getTargetRepRange(goal, meta, targetRPE);
 const midReps = Math.round((repRange[0] + repRange[1]) / 2);

 // Step 1: determine if this is a new exercise or continuing
 if(!bestE1RM){
 // No history — recommend starting light with technique focus
 return {
 suggestedWeight: null,
 suggestedReps: repRange[1],
 suggestedRPE: 7,
 e1RM: null,
 explanation: "You have not logged this exercise yet. Pick a weight you could lift for 2 or 3 more reps (effort 7 to 8), then log it.",
 lastSession: null,
 targetPct: null
 };
 }

 // Step 2: get the %1RM for suggested reps at target RPE
 const targetPct = rpePct(midReps, targetRPE);
 if(!targetPct){
 return { suggestedWeight: null, suggestedReps: midReps, suggestedRPE: targetRPE, e1RM: bestE1RM, explanation: "The effort number must be from 6 to 10.", lastSession: last, targetPct: null };
 }

 // Step 3: compute suggested raw weight
 const rawWeight = bestE1RM * (targetPct / 100);
 const inc = meta.inc > 0 ? meta.inc : 2.5;
 const rounded = Math.round(rawWeight / inc) * inc;

 // Step 4: adjust based on last session
 let adjWeight = rounded;
 let adjReps = midReps;
 let adjRPE = targetRPE;
 let explanation = '';

 if(last){
 const lastMidRep = last.reps || midReps;
 const lastRPE = last.rpe || targetRPE;
 const lastWeight = last.weight || 0;

 if(lastRPE < targetRPE - 0.5 && adjWeight > lastWeight){
 // Last session was easier than target — increase load
 adjWeight = Math.max(adjWeight, Math.round((lastWeight + inc) / inc) * inc);
 explanation = 'Last time was effort '+lastRPE+', easier than the target of '+targetRPE+'. Go a little heavier.';
 } else if(lastRPE > targetRPE + 0.5){
 // Last session was harder than target — hold or reduce
 adjWeight = Math.min(adjWeight, Math.round(lastWeight / inc) * inc);
 adjWeight = Math.max(adjWeight, Math.round((lastWeight - inc) / inc) * inc);
 explanation = 'Last time was effort '+lastRPE+', harder than the target of '+targetRPE+'. Stay at this weight or drop a little.';
 } else if(lastRPE >= targetRPE - 0.5 && lastRPE <= targetRPE + 0.5 && last.reps >= repRange[1] - 1){
 // Hit target RPE at top of rep range — double progression: bump weight, drop reps
 adjWeight = Math.round((lastWeight + inc) / inc) * inc;
 adjReps = repRange[0];
 explanation = 'You did '+last.reps+' reps at effort '+lastRPE+'. Go up to '+adjWeight+' kg and do '+adjReps+' reps.';
 } else {
 explanation = 'Keep building from last time.';
 }
 } else {
 explanation = 'This is your first logged session for this exercise. Start at this weight.';
 }

 return {
 suggestedWeight: adjWeight,
 suggestedReps: adjReps,
 suggestedRPE: adjRPE,
 e1RM: bestE1RM,
 explanation: explanation,
 lastSession: last,
 targetPct: targetPct
 };
 }

 // ─── Safety Layer ───
 function getDeloadInterval(trainingAge){
 const intervals = { novice: 6, intermediate: 5, advanced: 4 };
 return intervals[trainingAge] || 5;
 }

 function checkSafety(exName, suggestion, currentDayIdx, program, logs, loadHistory, painFlags, trainingAge){
 const meta = getMeta(exName);
 const warnings = [];
 let blocked = false;
 let substitute = null;
 let severity = 'safe';

 // 1. Pain gate
 const pain = painFlags[exName] || 'green';
 if(pain === 'red'){
 blocked = true;
 substitute = meta.subs && meta.subs.length > 0 ? meta.subs[0] : null;
 severity = 'danger';
 warnings.push('You marked this as painful. Do not do it today. '+(substitute?'Try this instead: '+substitute+'.':'See a doctor or physio.'));
 } else if(pain === 'yellow'){
 severity = 'warn';
 warnings.push('You marked a little pain. Keep the weight down and think about a different exercise.');
 }

 // 2. Weekly volume check (MRV ceiling)
 if(!blocked && program && logs){
 const weeklyVol = getWeeklyVolumeForMuscle(exName, program, logs);
 const volTargets = lsGet('mos_vol_targets', {});
 const primaryMuscle = findPrimaryMuscle(exName, program);
 if(primaryMuscle && volTargets[primaryMuscle]){
 const mrv = volTargets[primaryMuscle].mrv || 99;
 if(weeklyVol >= mrv){
 severity = 'danger';
 warnings.push('You have done the most sets you can recover from this week for '+volTargets[primaryMuscle].name+'. More sets may slow your recovery.');
 }
 }
 }

 // 3. 10% rule: check if suggested weight jump is >10% from last logged weight
 const last = getLastSession(exName, loadHistory);
 if(last && last.weight > 0 && suggestion && suggestion.suggestedWeight){
 const jump = (suggestion.suggestedWeight - last.weight) / last.weight;
 if(jump > 0.10){
 const capped = Math.round(last.weight * 1.10 / meta.inc) * meta.inc;
 if(suggestion.suggestedWeight > capped){
 warnings.push('That would be a jump of '+(jump*100).toFixed(1)+'%. The limit is 10%, so use '+(capped)+' kg.');
 suggestion.suggestedWeight = capped;
 }
 }
 }

 // 4. RPE ceiling for hypertrophy work
 if(suggestion && suggestion.suggestedRPE > 9){
 suggestion.suggestedRPE = 9;
 warnings.push('Effort is held at 9 to stay safe.');
 }

 // 5. Tendon-lag rule: isolations at stretch position, >5% jump in <2 weeks
 if(meta.type === 'isolation' && last && suggestion && suggestion.suggestedWeight){
 const jump = (suggestion.suggestedWeight - last.weight) / last.weight;
 if(jump > 0.05 && last.date){
 const twoWeeksAgo = new Date(Date.now() - 14*86400000).toISOString().split('T')[0];
 if(last.date >= twoWeeksAgo){
 const capped = Math.round(last.weight * 1.05 / meta.inc) * meta.inc;
 if(suggestion.suggestedWeight > capped){
 warnings.push('Tendons adapt slowly, so small exercises go up by 5% at most over 2 weeks ('+capped+' kg).');
 suggestion.suggestedWeight = capped;
 }
 }
 }
 }

 return { safe: !blocked, blocked, warnings, severity, substitute };
 }

 function shouldDeload(tracker, trainingAge, recentRpeOvershoots){
 const interval = getDeloadInterval(trainingAge);
 const weeksSince = tracker.sessionCount;
 let reason = null;

 if(weeksSince >= interval){
 reason = 'Time for an easier week: '+weeksSince+' since your last one, and the plan is every '+interval+'.';
 } else if(recentRpeOvershoots >= 2){
 reason = 'Take an easier week. Your sets were harder than planned by 1 or more for 2 sessions in a row.';
 }

 if(reason){
 return { needed: true, reason, suggestion: 'Reduce sets by ~50%, cap RPE at 6–7 for this session.' };
 }
 return { needed: false, reason: null, suggestion: null };
 }

 // ─── Volume Tracking Helpers ───
 function getWeeklyVolumeForMuscle(exName, program, logs){
 // Compute logged sets this week per muscle group
 const volByMuscle = {};
 MUSCLE_GROUPS.forEach(m => volByMuscle[m.id] = 0);

 // Find this week's dates (last 7 days)
 const weekAgo = new Date(Date.now() - 7*86400000).toISOString().split('T')[0];
 const today = new Date().toISOString().split('T')[0];

 Object.keys(logs).forEach(dateStr => {
 if(dateStr < weekAgo || dateStr > today) return;
 Object.keys(logs[dateStr]).forEach(eid => {
 const sets = logs[dateStr][eid].sets || [];
 // Estimate muscle from exercise name in eid (format: "dayName__exerciseName")
 const exNameFromKey = eid.includes('__') ? eid.split('__')[1] : eid;
 const meta = getMeta(exNameFromKey);
 // Find primary muscle in program
 const primary = findPrimaryMuscleFromAllSplits(exNameFromKey);
 if(primary && volByMuscle[primary] !== undefined){
 const count = sets.filter(s => s && s.weight && parseFloat(s.weight) > 0).length;
 volByMuscle[primary] += count;
 }
 });
 });

 if(exName){
 const pm = findPrimaryMuscleFromAllSplits(exName);
 return pm ? volByMuscle[pm] || 0 : 0;
 }
 return volByMuscle;
 }

 function findPrimaryMuscle(exName, program){
 if(!program) return null;
 for(const day of program.days){
 for(const ex of day.exercises){
 if(ex.name === exName) return ex.primary || null;
 }
 }
 return null;
 }

 function findPrimaryMuscleFromAllSplits(exName){
 for(const sk in SPLITS){
 for(const day of SPLITS[sk].days){
 for(const ex of day.exercises){
 if(ex.name === exName) return ex.primary || null;
 }
 }
 }
 // Fallback heuristic
 const map = {
 'squat':'quads','bench':'chest','row':'back','curl':'biceps','raise':'shoulders',
 'press':'chest','pulldown':'back','pull':'back','deadlift':'hamstrings','leg':'quads',
 'calf':'calves','triceps':'triceps','bicep':'biceps','fly':'chest','shrug':'traps',
 'thrust':'glutes','adduct':'quads','abduct':'glutes','hip':'glutes','forearm':'forearms',
 'row':'back','lateral':'shoulders','delt':'shoulders','rdl':'hamstrings','ext':'triceps'
 };
 const lower = exName.toLowerCase();
 for(const k in map){
 if(lower.includes(k)) return map[k];
 }
 return null;
 }

 function getWeeklyVolumeByMuscleForDashboard(logs, program, volTargets){
 const vol = {};
 MUSCLE_GROUPS.forEach(m => vol[m.id] = 0);

 const weekAgo = new Date(Date.now() - 7*86400000).toISOString().split('T')[0];
 const today = new Date().toISOString().split('T')[0];

 Object.keys(logs).forEach(dateStr => {
 if(dateStr < weekAgo || dateStr > today) return;
 Object.keys(logs[dateStr]).forEach(eid => {
 const sets = logs[dateStr][eid].sets || [];
 const exName = eid.includes('__') ? eid.split('__')[1] : eid;
 const primary = findPrimaryMuscleFromAllSplits(exName);
 if(primary && vol[primary] !== undefined){
 vol[primary] += sets.filter(s => s && s.weight && parseFloat(s.weight) > 0).length;
 }
 });
 });

 return vol;
 }

 // ═══════════════════════════════════════════════════════════
 // UI STATE
 // ═══════════════════════════════════════════════════════════

 // Shown names only. The stored split, day and exercise names must not change: saved logs use them as keys.
 const SPLIT_LABELS = {
  fullbody_3: 'Full body, 3 days a week', upper_lower_4: 'Upper and lower, 4 days a week', ppl_6: 'Push, pull, legs, 6 days a week',
  torso_limbs_4: 'Torso and limbs, 4 days a week', arnold_3r: 'Arnold split, 6 days a week',
  ppl_rest_ul_6: 'Push, pull, legs, then upper and lower, 6 days a week', arnold_rest_4: 'Arnold split with rest, 4 days a week'
 };
 const GOAL_LABELS = { hypertrophy: 'bigger muscles', strength: 'strength', both: 'size and strength' };
 function splitLabel(key){ return SPLIT_LABELS[key] || (SPLITS[key] ? SPLITS[key].name : ''); }
 function dayLabel(name){ return name.replace(/\s*—\s*/g, ': '); }
 function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;'); }

 let currentStep = 1;
 let selectedDayIdx = 0;
 let activeSplit = null; // the SPLITS key
 let activeProgram = null; // from training_tool

 function goToStep(n){
 currentStep = n;
 document.querySelectorAll('.step-content').forEach(s=>s.classList.toggle('active', s.id === 'step'+n));
 document.querySelectorAll('.step').forEach(s=>{
 const on = parseInt(s.dataset.step) === n;
 s.classList.toggle('active', on);
 if(on) s.setAttribute('aria-current','step'); else s.removeAttribute('aria-current');
 });
 const top = document.getElementById('stepper');
 if(top.getBoundingClientRect().top < 0) top.scrollIntoView();
 }

 function openStep(n){
 if(n === 2) renderVolumeDashboard();
 if(n === 3) renderLoadCalculator();
 goToStep(n);
 }

 document.querySelectorAll('.step').forEach(s=>{
 s.addEventListener('click', function(){ openStep(parseInt(this.dataset.step)); });
 });

 // ═══════════════════════════════════════════════════════════
 // STEP 1: Session Selector
 // ═══════════════════════════════════════════════════════════

 function tryLoadFromTrainingTool(){
 const prog = lsGet('mos_program', null);
 const splitProf = lsGet('mos_split_profile', null);
 const volTargets = lsGet('mos_vol_targets', null);
 const volInputs = lsGet('mos_vol_inputs', null);

 if(prog && prog.splitName){
 activeProgram = prog;
 // Find matching split key
 for(const sk in SPLITS){
 if(SPLITS[sk].name === prog.splitName){
 activeSplit = sk;
 break;
 }
 }
 if(!activeSplit && splitProf && splitProf.key && SPLITS[splitProf.key]){
 activeSplit = splitProf.key;
 }
 return true;
 }
 if(splitProf && splitProf.key && SPLITS[splitProf.key]){
 activeSplit = splitProf.key;
 return true;
 }
 return false;
 }

 function renderSessionSelector(){
 const select = document.getElementById('splitSelect');
 select.innerHTML = '';

 let hasSaved = tryLoadFromTrainingTool();
 const volInputs = lsGet('mos_vol_inputs', null);

 // Populate split dropdown
 Object.keys(SPLITS).forEach(key => {
 const s = SPLITS[key];
 const opt = document.createElement('option');
 opt.value = key;
 opt.textContent = splitLabel(key);
 if(key === activeSplit) opt.selected = true;
 select.appendChild(opt);
 });

 if(activeSplit){
 select.value = activeSplit;
 }

 // Set training age/goal from saved inputs if available
 if(volInputs){
 document.getElementById('taSelect').value = volInputs.ta || 'intermediate';
 document.getElementById('goalSelect').value = volInputs.goal || 'hypertrophy';
 }

 // Show profile recap
 updateSessionProfile();
 renderDayTabs();
 }

 function updateSessionProfile(){
 const profile = document.getElementById('sessionProfile');
 const prog = lsGet('mos_program', null);
 const volTargets = lsGet('mos_vol_targets', null);

 let html = '';
 if(prog && activeSplit){
 html = 'Your saved program: <strong>'+esc(prog.splitName)+'</strong>, '+prog.totalSets+' sets a week, '+prog.totalExercises+' exercises.';
 profile.style.display = 'block';
 } else {
 profile.style.display = 'none';
 return;
 }
 if(volTargets){
 const focusCount = Object.values(volTargets).filter(t => t.priority === 'focus').length;
 html += ' You are focusing on '+focusCount+' muscles.';
 }
 profile.innerHTML = html;
 }

 function renderDayTabs(){
 const container = document.getElementById('dayTabContainer');
 const splitKey = document.getElementById('splitSelect').value;
 activeSplit = splitKey;
 const split = SPLITS[splitKey];
 if(!split){ container.innerHTML = '<p>Pick a split first.</p>'; return; }

 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];

 let html = '<div class="day-tabs">';
 split.days.forEach((day, di) => {
 const isToday = di === selectedDayIdx;
 let hasLog = false;
 // Check if any exercise for this day has been logged this week
 const weekAgo = new Date(Date.now() - 7*86400000).toISOString().split('T')[0];
 Object.keys(logs).forEach(ds => {
 if(ds < weekAgo) return;
 Object.keys(logs[ds]).forEach(eid => {
 if(eid.startsWith(day.name + '__')){
 const sets = logs[ds][eid].sets || [];
 if(sets.some(s => s && s.weight && parseFloat(s.weight) > 0)) hasLog = true;
 }
 });
 });
 html += '<button type="button" class="day-tab'+(isToday?' active':'')+'" aria-pressed="'+isToday+'" data-day="'+di+'"><strong>Day '+(di+1)+'</strong> <span>'+dayLabel(day.name)+(hasLog?' (logged this week)':'')+'</span></button>';
 });
 html += '</div>';
 container.innerHTML = html;

 // Wire day tabs
 container.querySelectorAll('.day-tab').forEach(btn => {
 btn.addEventListener('click', function(){
 container.querySelectorAll('.day-tab').forEach(b=>{ b.classList.toggle('active', b === this); b.setAttribute('aria-pressed', String(b === this)); });
 selectedDayIdx = parseInt(this.dataset.day);
 });
 });

 document.getElementById('sessionNoData').style.display = 'none';
 }

 document.getElementById('splitSelect').addEventListener('change', function(){
 activeSplit = this.value;
 selectedDayIdx = 0;
 updateSessionProfile();
 renderDayTabs();
 });

 document.getElementById('goToVolBtn').addEventListener('click', function(){ openStep(2); });
 document.getElementById('goToLogBtn').addEventListener('click', function(){ openStep(3); });

 // ═══════════════════════════════════════════════════════════
 // STEP 2: Volume Dashboard
 // ═══════════════════════════════════════════════════════════

 function renderVolumeDashboard(){
 const trainingAge = document.getElementById('taSelect').value;
 const goal = document.getElementById('goalSelect').value;
 const logs = lsGet('mos_logs', {});
 const volTargets = lsGet('mos_vol_targets', {});
 const table = VOLUME_TABLES[trainingAge][goal];
 const weeklyVol = getWeeklyVolumeByMuscleForDashboard(logs, null, volTargets);

 // Try to get vol input priorities
 const volInputs = lsGet('mos_vol_inputs', null);
 const priorities = {};
 if(volInputs && volInputs.priorities){
 volInputs.priorities.forEach(p => priorities[p.id] = p.priority);
 }

 document.getElementById('volWeekLabel').textContent = 'in the last 7 days';

 let html = '';
 MUSCLE_GROUPS.forEach(m => {
 const volId = MUSCLE_VOL_MAP[m.id];
 const vol = table[volId] || [4,8,12];
 const priority = priorities[m.id] || 'focus';
 const mult = priority === 'focus' ? 1.0 : 0.55;
 const mev = Math.round(vol[0] * mult);
 const mav = Math.round(vol[1] * mult);
 const mrv = Math.round(vol[2] * mult);
 const logged = weeklyVol[m.id] || 0;
 const maxVal = Math.max(mrv, logged, 1);
 const isOver = logged > mrv;

 html += '<div class="vol-row">'+
 '<div class="vol-top"><strong>'+m.name+'</strong><span class="num"><strong>'+logged+'</strong> done, aim for '+mev+' to '+mav+(isOver?' <span class="over-note">Too many</span>':'')+'</span></div>'+
 '<div class="vol-bar-wrap" role="img" aria-label="'+m.name+': '+logged+' sets done, aim for '+mev+' to '+mav+', most you can recover from '+mrv+'">'+
 '<div class="vol-bar-mav" style="left:'+(mev/maxVal*100)+'%;width:'+((mav-mev)/maxVal*100)+'%"></div>'+
 '<div class="vol-bar-logged'+(isOver?' over':'')+'" style="width:'+(logged/maxVal*100)+'%"></div>'+
 '</div></div>';
 });

 document.getElementById('volDashboard').innerHTML = html;
 }

 document.getElementById('backToSessBtn').addEventListener('click', function(){ goToStep(1); });
 document.getElementById('goToTrainBtn').addEventListener('click', function(){ openStep(3); });

 // ═══════════════════════════════════════════════════════════
 // STEP 3: Load Calculator + Logger
 // ═══════════════════════════════════════════════════════════

 // statusOnly: refresh the advice in each card but leave the boxes being typed in alone
 function renderLoadCalculator(statusOnly){
 const splitKey = document.getElementById('splitSelect').value;
 const split = SPLITS[splitKey];
 const goal = document.getElementById('goalSelect').value;
 const trainingAge = document.getElementById('taSelect').value;
 if(!split || !split.days[selectedDayIdx]) return;

 const day = split.days[selectedDayIdx];
 const logs = lsGet('mos_logs', {});
 const loadHistory = getLoadHistory();
 const painFlags = getPainFlags();
 const tracker = getDeloadTracker();
 const today = new Date().toISOString().split('T')[0];

 // Deload check
 const recentOvershoots = tracker.consecutiveOvershoot || 0;
 const deloadResult = shouldDeload(tracker, trainingAge, recentOvershoots);

 document.getElementById('trainDayHeader').textContent = 'Day '+(selectedDayIdx+1)+', '+dayLabel(day.name);

 // Session info
 const sessionInfo = document.getElementById('trainSessionInfo');
 let infoHtml = splitLabel(splitKey)+'. Goal: '+GOAL_LABELS[goal]+'.';
 if(deloadResult.needed){
 infoHtml += '<br><strong>'+deloadResult.reason+'</strong>';
 }
 sessionInfo.innerHTML = infoHtml;
 sessionInfo.style.display = 'block';

 if(day.restDay){
 document.getElementById('exerciseCards').innerHTML =
 '<div class="rest-card"><h3>Rest day</h3><p>No lifting today.</p><ul class="ticks">'+
 '<li>Sleep 7 to 9 hours. Muscle grows while you rest.</li>'+
 '<li>Walk 6,000 to 10,000 steps.</li>'+
 '<li>Drink enough water and eat your daily protein.</li>'+
 '<li>If you like, stretch for 15 to 20 minutes.</li></ul></div>';
 return;
 }

 // Deload tracker
 const dt = document.getElementById('deloadTracker');
 if(tracker.sessionCount > 0 || tracker.lastDeloadDate){
 dt.style.display = '';
 const weeksSince = tracker.sessionCount;
 const interval = getDeloadInterval(trainingAge);
 const remaining = Math.max(0, interval - weeksSince);
 dt.innerHTML = '<span><strong>'+weeksSince+'</strong> of '+interval+' until an easier week</span>'+
 '<span>'+(deloadResult.needed?'<strong>Take it now</strong>':'<strong>'+remaining+'</strong> to go')+'</span>';
 } else {
 dt.style.display = 'none';
 }

 // Render exercise cards
 const container = document.getElementById('exerciseCards');
 let html = '';

 day.exercises.forEach((ex, ei) => {
 const meta = getMeta(ex.name);
 const suggestion = suggestNextLoad(ex.name, goal, trainingAge, loadHistory);
 const safety = checkSafety(ex.name, suggestion, selectedDayIdx, null, logs, loadHistory, painFlags, trainingAge);

 const cardClass = painFlags[ex.name] === 'red' ? 'ex-card pain-red' :
 painFlags[ex.name] === 'yellow' ? 'ex-card pain-yellow' :
 safety.severity === 'safe' ? 'ex-card safe-green' : 'ex-card';

 const safeId = ('card_'+selectedDayIdx+'_'+ex.name).replace(/[^a-zA-Z0-9]/g,'_');

 html += '<div class="'+cardClass+'" id="'+safeId+'">'+
 '<h3 class="ex-name">'+(ei+1)+'. '+ex.name+'</h3><div class="ex-status">';

 // Weight for today
 if(!safety.blocked && suggestion.suggestedWeight !== null){
 html += '<p class="suggest"><span class="suggest-val">'+(suggestion.suggestedWeight > 0 ? suggestion.suggestedWeight+' kg' : 'Your bodyweight')+'</span> '+
 '<span>for '+suggestion.suggestedReps+' reps at effort '+suggestion.suggestedRPE+'</span></p>'+
 '<p>'+suggestion.explanation+(suggestion.targetPct ? ' This is about '+(suggestion.targetPct).toFixed(0)+'% of your estimated max.' : '')+'</p>';
 } else if(!safety.blocked) {
 html += '<p class="suggest"><span class="suggest-val">Start light</span></p><p>'+suggestion.explanation+'</p>';
 }

 // Safety warnings
 if(safety.warnings.length > 0){
 html += '<div class="'+(safety.blocked?'safety-block':'safety-warning')+'">'+safety.warnings.map(w => '<p>'+w.trim()+'</p>').join('');
 if(safety.blocked && safety.substitute){
 html += '<p>If you do <strong>'+safety.substitute+'</strong>, log it below.</p>';
 }
 html += '</div>';
 }

 // Last session and estimated max
 const last = suggestion.lastSession;
 html += '<p class="muted">'+(last ? 'Last time: '+last.weight+' kg for '+last.reps+' at effort '+last.rpe+'. ' : '')+
 (suggestion.e1RM ? 'Estimated max: '+suggestion.e1RM+' kg. ' : '')+
 (meta.inc>0 ? 'Go up in steps of '+meta.inc+' kg.' : 'Bodyweight exercise.')+'</p></div>';

 // Pain check-in
 const currentPain = painFlags[ex.name] || 'green';
 const pains = [['green','No pain'],['yellow','A little'],['red','It hurts']];
 html += '<div class="pain-group" role="group" aria-label="Pain in '+ex.name+'">'+pains.map(p =>
 '<button type="button" class="pain-btn'+(currentPain===p[0]?' active-'+p[0]:'')+'" aria-pressed="'+(currentPain===p[0])+'" data-ex="'+ex.name+'" data-pain="'+p[0]+'">'+p[1]+'</button>').join('')+'</div>';

 // Set logger
 const eid = day.name + '__' + ex.name;
 const dayLog = logs[today] && logs[today][eid] ? logs[today][eid] : null;
 const sets = (dayLog && dayLog.sets && dayLog.sets.length > 0) ? dayLog.sets : [{weight:'',reps:'',rpe:''},{weight:'',reps:'',rpe:''},{weight:'',reps:'',rpe:''}];

 html += '<div class="set-log-area">'+
 '<div class="set-row set-head" aria-hidden="true"><span>Set</span><span>kg</span><span>Reps</span><span>Effort</span><span></span></div>'+
 '<div id="sets_'+safeId+'">';
 sets.forEach((set, si) => {
 html += '<div class="set-row" data-ex="'+ex.name+'" data-set="'+si+'">'+
 '<span class="set-lbl">'+(si+1)+'</span>'+
 '<input type="number" inputmode="decimal" min="0" step="any" aria-label="'+ex.name+', set '+(si+1)+', weight in kg" value="'+(set.weight||'')+'" data-ex="'+ex.name+'" data-set="'+si+'" data-field="weight">'+
 '<input type="number" inputmode="numeric" min="0" step="1" aria-label="'+ex.name+', set '+(si+1)+', reps" value="'+(set.reps||'')+'" data-ex="'+ex.name+'" data-set="'+si+'" data-field="reps">'+
 '<input type="number" inputmode="decimal" min="6" max="10" step="0.5" aria-label="'+ex.name+', set '+(si+1)+', effort from 6 to 10" value="'+(set.rpe||'')+'" data-ex="'+ex.name+'" data-set="'+si+'" data-field="rpe">'+
 '<button type="button" class="del-set-btn" aria-label="Delete set '+(si+1)+' of '+ex.name+'" data-ex="'+ex.name+'" data-set="'+si+'">&times;</button>'+
 '</div>';
 });
 html += '</div>'+
 '<div class="set-actions"><button type="button" class="btn btn-line btn-sm add-set-btn" data-ex="'+ex.name+'">Add a set</button>'+
 '<button type="button" class="rm-ex-btn" data-exname="'+ex.name+'">Clear today\'s sets</button></div>'+
 '</div>';

 html += '</div>'; // end ex-card
 });

 if(statusOnly){
 const fresh = document.createElement('div');
 fresh.innerHTML = html;
 fresh.querySelectorAll('.ex-card').forEach(card => {
 const old = document.getElementById(card.id);
 if(!old) return;
 old.className = card.className;
 old.querySelector('.ex-status').innerHTML = card.querySelector('.ex-status').innerHTML;
 });
 return;
 }
 container.innerHTML = html;

 // Wire: input saving
 container.querySelectorAll('.set-row input').forEach(inp => {
 inp.addEventListener('input', function(){
 const exName = this.dataset.ex;
 const setIdx = parseInt(this.dataset.set);
 const field = this.dataset.field;
 const value = this.value;
 saveSetLog(exName, setIdx, field, value);
 updateSessionSummary();
 updateE1RM(exName);
 });
 });

 // Wire: delete set
 container.querySelectorAll('.del-set-btn').forEach(btn => {
 btn.addEventListener('click', function(){
 const exName = this.dataset.ex;
 const setIdx = parseInt(this.dataset.set);
 deleteSetLog(exName, setIdx);
 });
 });

 // Wire: add set
 container.querySelectorAll('.add-set-btn').forEach(btn => {
 btn.addEventListener('click', function(){
 const exName = this.dataset.ex;
 addSetLog(exName);
 });
 });

 // Wire: remove exercise
 container.querySelectorAll('.rm-ex-btn').forEach(btn => {
 btn.addEventListener('click', function(){
 const exName = this.dataset.exname;
 if(confirm('Clear the sets you logged today for '+exName+'?')){
 removeExerciseLog(exName);
 }
 });
 });

 // Wire: pain buttons
 container.querySelectorAll('.pain-btn').forEach(btn => {
 btn.addEventListener('click', function(){
 const exName = this.dataset.ex;
 const pain = this.dataset.pain;
 const pf = getPainFlags();
 pf[exName] = pain;
 lsSet(PF_KEY, pf);
 // Re-render to update card colors
 renderLoadCalculator();
 });
 });

 updateSessionSummary();

 if(window.MOS_Charts && document.getElementById('rpeCurveChart')){
    // Same formula as the load suggestions (rpePct), so the curve and the numbers agree
    const curveReps = 5;
    const curve = [];
    for(let rpe = 6; rpe <= 10; rpe += 0.5){
      curve.push({ label: String(rpe), value: Math.round(rpePct(curveReps, rpe) * 10) / 10 });
    }
    MOS_Charts.createLineChart(document.getElementById('rpeCurveChart'), {
      height: 210,
      unit: '%',
      title: 'Weight for a set of ' + curveReps + ' reps, by effort',
      yLabel: '% of your max',
      xLabel: 'Effort (10 = no reps left)',
      data: curve
    });
  }
 }

 // ─── Session Summary ───
 function updateSessionSummary(){
 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];
 const dayLog = logs[today] || {};
 let totalSets = 0, totalReps = 0, totalEx = 0, totalTonnage = 0;

 Object.keys(dayLog).forEach(eid => {
 const sets = dayLog[eid].sets || [];
 const valid = sets.filter(s => s && s.weight && parseFloat(s.weight) > 0);
 if(valid.length > 0) totalEx++;
 totalSets += valid.length;
 valid.forEach(s => {
  const r = parseInt(s.reps) || 0;
  const w = parseFloat(s.weight) || 0;
  totalReps += r;
  totalTonnage += (r * w);
 });
 });

 const strain = Math.min(21.0, (1 - Math.exp(-0.00032 * totalTonnage)) * 17.5 + (totalSets * 0.35));

 document.getElementById('sumSets').textContent = totalSets;
 document.getElementById('sumVol').textContent = totalReps;
 document.getElementById('sumEx').textContent = totalEx;
 const strainEl = document.getElementById('sumStrain');
 if(strainEl) strainEl.textContent = strain.toFixed(1);
 }

 // ─── Logging Helpers ───
 function getCurrentDayName(){
 const splitKey = document.getElementById('splitSelect').value;
 const split = SPLITS[splitKey];
 if(!split || !split.days[selectedDayIdx]) return '';
 return split.days[selectedDayIdx].name;
 }

 // Fill empty rows above the one being used, so no saved row is missing
 function padSets(sets, n){
 for(let i = 0; i < Math.max(n, sets.length); i++) if(!sets[i]) sets[i] = {weight:'',reps:'',rpe:''};
 }
 function shownSets(exName){
 return Array.from(document.querySelectorAll('#exerciseCards .set-row')).filter(r => r.dataset.ex === exName).length;
 }

 function saveSetLog(exName, setIdx, field, value){
 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];
 const dayName = getCurrentDayName();
 const eid = dayName + '__' + exName;

 if(!logs[today]) logs[today] = {};
 if(!logs[today][eid]) logs[today][eid] = { sets: [] };
 padSets(logs[today][eid].sets, setIdx + 1);
 logs[today][eid].sets[setIdx][field] = value;
 lsSet('mos_logs', logs);

 // If all three fields filled, update load history
 const set = logs[today][eid].sets[setIdx];
 if(set.weight && set.reps && set.rpe && parseFloat(set.weight) > 0 && parseInt(set.reps) > 0 && parseFloat(set.rpe) > 0){
 updateLoadHistory(exName, set, today, dayName);
 }
 }

 function updateLoadHistory(exName, set, dateStr, dayName){
 const h = getLoadHistory();
 if(!h[exName]) h[exName] = [];
 const e1rm = estimate1RM(parseFloat(set.weight), parseInt(set.reps), parseFloat(set.rpe));
 if(!e1rm) return;
 // Avoid duplicate entries for same date+set
 const exists = h[exName].some(e => e.date === dateStr && e.weight === parseFloat(set.weight) && e.reps === parseInt(set.reps));
 if(exists) return;
 h[exName].push({
 date: dateStr,
 weight: parseFloat(set.weight),
 reps: parseInt(set.reps),
 rpe: parseFloat(set.rpe),
 e1RM: e1rm,
 dayName: dayName
 });
 saveLoadHistory(h);
 }

 function updateE1RM(exName){
 renderLoadCalculator(true);
 }

 function deleteSetLog(exName, setIdx){
 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];
 const dayName = getCurrentDayName();
 const eid = dayName + '__' + exName;

 if(logs[today] && logs[today][eid]){
 padSets(logs[today][eid].sets, shownSets(exName));
 logs[today][eid].sets.splice(setIdx, 1);
 if(!logs[today][eid].sets.some(s => s.weight || s.reps || s.rpe)) logs[today][eid].sets = [];
 if(logs[today][eid].sets.length === 0) delete logs[today][eid];
 if(Object.keys(logs[today][eid] || {}).length === 0) delete logs[today][eid];
 lsSet('mos_logs', logs);
 }
 renderLoadCalculator();
 }

 function addSetLog(exName){
 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];
 const dayName = getCurrentDayName();
 const eid = dayName + '__' + exName;

 if(!logs[today]) logs[today] = {};
 if(!logs[today][eid]) logs[today][eid] = { sets: [] };
 padSets(logs[today][eid].sets, shownSets(exName) + 1);
 lsSet('mos_logs', logs);
 renderLoadCalculator();
 }

 function removeExerciseLog(exName){
 const logs = lsGet('mos_logs', {});
 const today = new Date().toISOString().split('T')[0];
 const dayName = getCurrentDayName();
 const eid = dayName + '__' + exName;

 if(logs[today] && logs[today][eid]){
 delete logs[today][eid];
 if(Object.keys(logs[today]).length === 0) delete logs[today];
 lsSet('mos_logs', logs);
 }
 renderLoadCalculator();
 }

 // ─── Back from Step 3 ───
 document.getElementById('backToVolFromTrainBtn').addEventListener('click', function(){ goToStep(2); });

 // ─── Deload Tracker Update ───
 function updateDeloadTracker(){
 const logs = lsGet('mos_logs', {});
 const loadHistory = getLoadHistory();
 const tracker = getDeloadTracker();
 const trainingAge = document.getElementById('taSelect').value;
 const interval = getDeloadInterval(trainingAge);

 // Count unique training days logged this period
 const dates = Object.keys(logs).sort().reverse();
 const recentDates = dates.slice(0, Math.min(dates.length, interval * 7));

 // Count sessions since last deload
 let sessionCount = 0;
 let lastSessionRPEs = [];

 recentDates.forEach(d => {
 const dayLogs = logs[d];
 let hasValidSet = false;
 Object.keys(dayLogs).forEach(eid => {
 const sets = dayLogs[eid].sets || [];
 sets.forEach(s => {
 if(s && s.weight && s.reps && s.rpe && parseFloat(s.weight) > 0){
 hasValidSet = true;
 lastSessionRPEs.push(parseFloat(s.rpe));
 }
 });
 });
 if(hasValidSet) sessionCount++;
 });

 // Check for overshoots
 let consecutiveOvershoot = 0;
 // Simple: if average RPE across all recent sets > 8.5, count as overshoot
 if(lastSessionRPEs.length > 0){
 const avgRpe = lastSessionRPEs.reduce((a,b)=>a+b,0) / lastSessionRPEs.length;
 if(avgRpe > 8.5){
 consecutiveOvershoot = tracker.consecutiveOvershoot + 1;
 } else {
 consecutiveOvershoot = 0;
 }
 }

 tracker.sessionCount = sessionCount;
 tracker.consecutiveOvershoot = consecutiveOvershoot;
 tracker.totalSessions = (tracker.totalSessions || 0) + 1;
 tracker.trainingAge = trainingAge;
 lsSet(DT_KEY, tracker);
 }

 // Run deload tracker update on load
 setTimeout(updateDeloadTracker, 500);

 // ─── Export / Import for Load History ───
 document.getElementById('exportLoadDataBtn').addEventListener('click', function(){
 const data = {};
 data[LH_KEY] = getLoadHistory();
 data[DT_KEY] = getDeloadTracker();
 data[PF_KEY] = getPainFlags();
 // Also include training app keys
 TT_KEYS.forEach(k => {
 const v = localStorage.getItem(k);
 if(v) data[k] = JSON.parse(v);
 });
 const blob = new Blob([JSON.stringify({exported:new Date().toISOString(), version:2, data:data}, null, 2)], {type:'application/json'});
 const a = document.createElement('a');
 a.href = URL.createObjectURL(blob);
 a.download = 'muscle_os_rpe_data_' + new Date().toISOString().split('T')[0] + '.json';
 a.click();
 });

 document.getElementById('importLoadDataBtn').addEventListener('click', function(){
 document.getElementById('importLoadFile').click();
 });
 document.getElementById('importLoadFile').addEventListener('change', function(){
 if(!this.files || !this.files[0]) return;
 const reader = new FileReader();
 reader.onload = function(e){
 try {
 const parsed = JSON.parse(e.target.result);
 const imported = parsed.data || parsed;
 if(!imported || typeof imported !== 'object') throw new Error('the format is not right');
 let hasAny = false;
 if(imported[LH_KEY]){ lsSet(LH_KEY, imported[LH_KEY]); hasAny = true; }
 if(imported[DT_KEY]){ lsSet(DT_KEY, imported[DT_KEY]); hasAny = true; }
 if(imported[PF_KEY]){ lsSet(PF_KEY, imported[PF_KEY]); hasAny = true; }
 TT_KEYS.forEach(k => {
 if(imported[k] !== undefined){ localStorage.setItem(k, JSON.stringify(imported[k])); hasAny = true; }
 });
 if(!hasAny) throw new Error('it has no saved training data');
 alert('Your data is loaded.');
 location.reload();
 } catch(err){
 alert('That file could not be loaded: '+err.message);
 }
 };
 reader.readAsText(this.files[0]);
 this.value = '';
 });

 // ─── Reset Load History ───
 document.getElementById('resetLoadHistoryBtn').addEventListener('click', function(){
 if(!confirm('Delete your lift history, easier-week count and pain notes from this device? You cannot undo this. Save a copy first if you want to keep it.')) return;
 localStorage.removeItem(LH_KEY);
 localStorage.removeItem(DT_KEY);
 localStorage.removeItem(PF_KEY);
 alert('Your history is deleted.');
 location.reload();
 });

 // ═══════════════════════════════════════════════════════════
 // INIT
 // ═══════════════════════════════════════════════════════════

 renderSessionSelector();

 // ─── Quick answer: one recent set in, a weight out (same formulas as the log) ───
 const quick = document.getElementById('quickForm');
 function quickAnswer(){
 const val = id => parseFloat(document.getElementById(id).value);
 const out = document.getElementById('quickOut'), err = document.getElementById('quickErr');
 const max = val('qWeight') > 0 && val('qReps') > 0 ? estimate1RM(val('qWeight'), val('qReps'), val('qEffort')) : null;
 const pct = val('qWant') > 0 ? rpePct(val('qWant'), val('qTarget')) : null;
 const ok = !!(max && pct);
 err.hidden = ok; out.hidden = !ok;
 if(!ok) return;
 document.getElementById('quickKg').textContent = Math.round(max * pct / 100 / 2.5) * 2.5 + ' kg';
 document.getElementById('quickNote').textContent = 'for '+val('qWant')+' reps. Your estimated max is '+max+' kg.';
 }
 quick.addEventListener('submit', e => { e.preventDefault(); quickAnswer(); });
 quick.addEventListener('input', quickAnswer);
 quickAnswer();

})();
