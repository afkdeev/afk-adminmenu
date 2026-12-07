// Oyunun buyuleri: [ad, tur]. Kilit kimligi "Spell_" + ad. "other" turu teknik olanlardir, "hepsini ver" bunlari atlar.
const T = {
  essential: "Stupefy Protego Revelio Petrificus AimMode ParryCounter Finishers",
  control: "ArrestoMomentum Glacius Levioso Transformation Imperius",
  force: "Accio Depulso Descendo Flipendo Wingardium",
  damage: "Confringo Diffindo Expelliarmus Incendio Expulso",
  utility: "Disillusionment Lumos Reparo Alohomora Alohomora_L2 Alohomora_L3",
  transfiguration: "Conjuration Vanishment TransformationOverland",
  curse: "AvadaKedavra Crucio",
  other: "Aguamenti AMPushAOE AnimagusForm Apparition Confundo Engorgio Episkey ExpectoPatronum FiendFyre FinisherAMBossKiller FinisherBlackParticleExplode FinisherDeepFreeze FinisherFierySend FinisherFireStorm FinisherLightningStorm FinisherScarabBurst FinisherSuperSlams Finite Incarcerous Mechanic_ApparateBlink Obliviate Oppugno Reducio Silencio"
};
const AD = { Transformation: "Transformation", Imperius: "Imperio", Petrificus: "Petrificus Totalus", Wingardium: "Wingardium Leviosa", Expulso: "Bombarda", Vanishment: "Evanesco", Alohomora: "Alohomora I", Alohomora_L2: "Alohomora II", Alohomora_L3: "Alohomora III", Stupefy: "Stupefy", Conjuration: "Conjuring", TransformationOverland: "Altering" };
module.exports = Object.entries(T).flatMap(([cat, l]) => l.split(" ").map((n) => ({ id: "Spell_" + n, name: AD[n] || n.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2"), cat: n === "Imperius" ? "curse" : cat })));
