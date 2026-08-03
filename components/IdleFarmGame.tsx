"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CONTRACTS,
  EGG_TIERS,
  EPIC_RESEARCH,
  HABITATS,
  MISSIONS,
  RESEARCH,
  VEHICLES,
  applyOfflineProgress,
  clamp,
  computeStats,
  createInitialState,
  formatDuration,
  formatNumber,
  getActiveContract,
  getContractProgress,
  getEpicCost,
  getMissionProgress,
  getPurchaseCost,
  getResearchCost,
  normalizeState,
  type GameState,
  type TabId,
} from "@/lib/game";

const SAVE_KEY = "orbital-hatchery-save-v1";

interface Drone {
  id: number;
  top: number;
  duration: number;
  direction: 1 | -1;
  elite: boolean;
}

interface Notice {
  id: number;
  text: string;
  tone?: "good" | "warning" | "neutral";
}

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: string }> = [
  { id: "farm", label: "Ferme", icon: "⌂" },
  { id: "research", label: "Recherche", icon: "⌬" },
  { id: "habitats", label: "Habitats", icon: "⬡" },
  { id: "transport", label: "Transport", icon: "➤" },
  { id: "missions", label: "Missions", icon: "✓" },
  { id: "prestige", label: "Prestige", icon: "✦" },
];

export default function IdleFarmGame() {
  const [game, setGame] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("farm");
  const [holding, setHolding] = useState(false);
  const [drones, setDrones] = useState<Drone[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [offlineReport, setOfflineReport] = useState<{ seconds: number; earned: number } | null>(null);
  const gameRef = useRef<GameState | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const droneId = useRef(1);

  const showNotice = useCallback((text: string, tone: Notice["tone"] = "neutral") => {
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
    setNotice({ id: Date.now(), text, tone });
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2_600);
  }, []);

  useEffect(() => {
    const now = Date.now();
    let initial = createInitialState(now);
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) initial = normalizeState(JSON.parse(raw) as Partial<GameState>, now);
    } catch {
      window.localStorage.removeItem(SAVE_KEY);
    }

    const offline = applyOfflineProgress(initial, now);
    setGame(offline.game);
    gameRef.current = offline.game;
    if (offline.seconds > 45 && offline.earned > 0) {
      setOfflineReport({ seconds: offline.seconds, earned: offline.earned });
    }
  }, []);

  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  useEffect(() => {
    if (!game) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setGame((previous) => {
        if (!previous) return previous;
        const dt = clamp((now - previous.lastTickAt) / 1000, 0, 1);
        const stats = computeStats(previous, now);
        const manualHatched = holding
          ? Math.min(
              Math.max(0, stats.habitatCapacity - previous.chickens),
              stats.manualHatcheryPerSecond * dt,
            )
          : 0;
        const roomAfterManual = Math.max(
          0,
          stats.habitatCapacity - previous.chickens - manualHatched,
        );
        const autoHatched = Math.min(roomAfterManual, stats.internalHatcheryPerSecond * dt);
        const totalHatched = manualHatched + autoHatched;
        const shipped = stats.shippedPerSecond * dt;
        const earned = stats.incomePerSecond * dt;
        const runningMeter = holding
          ? clamp(previous.runningMeter + dt * 0.55, 0, 1)
          : clamp(previous.runningMeter - dt * 0.16, 0, 1);
        const activeContract = previous.activeContract;
        const contract = activeContract
          ? CONTRACTS.find((item) => item.id === activeContract.id)
          : undefined;
        const activeExpired = Boolean(
          activeContract && contract && now > activeContract.startedAt + contract.durationSeconds * 1000,
        );

        return {
          ...previous,
          cash: previous.cash + earned,
          chickens: previous.chickens + totalHatched,
          lifetimeChickens: previous.lifetimeChickens + totalHatched,
          manualHatches: previous.manualHatches + manualHatched,
          eggsShipped: previous.eggsShipped + shipped,
          lifetimeEarnings: previous.lifetimeEarnings + earned,
          runEarnings: previous.runEarnings + earned,
          runningMeter,
          activeContract: activeExpired ? null : previous.activeContract,
          lastTickAt: now,
        };
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [game !== null, holding]);

  useEffect(() => {
    if (!game) return;
    const save = () => {
      const current = gameRef.current;
      if (!current) return;
      const payload = { ...current, lastSavedAt: Date.now() };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      gameRef.current = payload;
    };
    const interval = window.setInterval(save, 3_000);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") save();
    };
    window.addEventListener("beforeunload", save);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      save();
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", save);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [game !== null]);

  useEffect(() => {
    if (!game) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const elite = Math.random() < 0.12;
      const drone: Drone = {
        id: droneId.current++,
        top: 17 + Math.random() * 38,
        duration: elite ? 11 : 8 + Math.random() * 5,
        direction: Math.random() > 0.5 ? 1 : -1,
        elite,
      };
      setDrones((current) => [...current.slice(-2), drone]);
      window.setTimeout(() => {
        setDrones((current) => current.filter((item) => item.id !== drone.id));
      }, drone.duration * 1_000);
    }, 12_000);
    return () => window.clearInterval(interval);
  }, [game !== null]);

  const stats = useMemo(() => (game ? computeStats(game) : null), [game]);

  const buyResearch = useCallback(
    (id: (typeof RESEARCH)[number]["id"]) => {
      setGame((previous) => {
        if (!previous) return previous;
        const item = RESEARCH.find((research) => research.id === id);
        if (!item) return previous;
        const level = previous.research[id];
        if (level >= item.maxLevel) return previous;
        const cost = getResearchCost(previous, item);
        if (previous.cash < cost) {
          showNotice("Crédits insuffisants", "warning");
          return previous;
        }
        return {
          ...previous,
          cash: previous.cash - cost,
          research: { ...previous.research, [id]: level + 1 },
        };
      });
    },
    [showNotice],
  );

  const buyEpic = useCallback(
    (id: (typeof EPIC_RESEARCH)[number]["id"]) => {
      setGame((previous) => {
        if (!previous) return previous;
        const item = EPIC_RESEARCH.find((research) => research.id === id);
        if (!item) return previous;
        const level = previous.epic[id];
        if (level >= item.maxLevel) return previous;
        const cost = getEpicCost(previous, item);
        if (previous.goldenCores < cost) {
          showNotice("Noyaux dorés insuffisants", "warning");
          return previous;
        }
        return {
          ...previous,
          goldenCores: previous.goldenCores - cost,
          epic: { ...previous.epic, [id]: level + 1 },
        };
      });
    },
    [showNotice],
  );

  const upgradeHabitat = useCallback(
    (slot: number) => {
      setGame((previous) => {
        if (!previous) return previous;
        const currentLevel = previous.habitats[slot];
        const nextLevel = currentLevel + 1;
        if (nextLevel >= HABITATS.length) return previous;
        const cost = getPurchaseCost(HABITATS[nextLevel].cost, previous);
        if (previous.cash < cost) {
          showNotice("Crédits insuffisants", "warning");
          return previous;
        }
        const habitats = [...previous.habitats];
        habitats[slot] = nextLevel;
        return { ...previous, cash: previous.cash - cost, habitats };
      });
    },
    [showNotice],
  );

  const upgradeVehicle = useCallback(
    (slot: number) => {
      setGame((previous) => {
        if (!previous) return previous;
        const currentLevel = previous.vehicles[slot];
        const nextLevel = currentLevel + 1;
        if (nextLevel >= VEHICLES.length) return previous;
        const cost = getPurchaseCost(VEHICLES[nextLevel].cost, previous);
        if (previous.cash < cost) {
          showNotice("Crédits insuffisants", "warning");
          return previous;
        }
        const vehicles = [...previous.vehicles];
        vehicles[slot] = nextLevel;
        return { ...previous, cash: previous.cash - cost, vehicles };
      });
    },
    [showNotice],
  );

  const upgradeEgg = useCallback(() => {
    setGame((previous) => {
      if (!previous) return previous;
      const currentStats = computeStats(previous);
      if (!currentStats.canUpgradeEgg || !currentStats.nextEgg) {
        showNotice("Valeur de ferme encore insuffisante", "warning");
        return previous;
      }
      showNotice(`${currentStats.nextEgg.name} débloqué`, "good");
      return {
        ...previous,
        cash: 75,
        currentEgg: previous.currentEgg + 1,
        chickens: 8,
        runningMeter: 0,
        habitats: [0, 0, 0, 0],
        vehicles: [0, 0, 0],
        research: createInitialState().research,
        activeContract: null,
        boosts: { revenueUntil: 0, hatcheryUntil: 0 },
        lastTickAt: Date.now(),
      };
    });
  }, [showNotice]);

  const prestige = useCallback(() => {
    setGame((previous) => {
      if (!previous) return previous;
      const reward = computeStats(previous).prestigeReward;
      if (reward <= 0) {
        showNotice("Développe encore cette exploitation avant le prestige", "warning");
        return previous;
      }
      const fresh = createInitialState(Date.now());
      showNotice(`+${formatNumber(reward, 0)} Noyaux d'âme`, "good");
      return {
        ...fresh,
        goldenCores: previous.goldenCores,
        soulCores: previous.soulCores + reward,
        epic: previous.epic,
        lifetimeChickens: previous.lifetimeChickens,
        eggsShipped: previous.eggsShipped,
        lifetimeEarnings: previous.lifetimeEarnings,
        manualHatches: previous.manualHatches,
        claimedMissions: previous.claimedMissions,
        completedContracts: previous.completedContracts,
      };
    });
  }, [showNotice]);

  const claimMission = useCallback(
    (id: string) => {
      setGame((previous) => {
        if (!previous || previous.claimedMissions.includes(id)) return previous;
        const mission = MISSIONS.find((item) => item.id === id);
        if (!mission || getMissionProgress(previous, mission) < mission.target) return previous;
        showNotice(`Mission accomplie : +${mission.reward} dorés`, "good");
        return {
          ...previous,
          goldenCores: previous.goldenCores + mission.reward,
          claimedMissions: [...previous.claimedMissions, id],
        };
      });
    },
    [showNotice],
  );

  const startContract = useCallback(
    (id: string) => {
      setGame((previous) => {
        if (!previous) return previous;
        if (previous.activeContract) {
          showNotice("Un ordre est déjà actif", "warning");
          return previous;
        }
        if (previous.completedContracts.includes(id)) return previous;
        showNotice("Ordre accepté", "good");
        return {
          ...previous,
          activeContract: { id, startedAt: Date.now(), startEggs: previous.eggsShipped },
        };
      });
    },
    [showNotice],
  );

  const claimContract = useCallback(
    (id: string) => {
      setGame((previous) => {
        if (!previous || previous.activeContract?.id !== id) return previous;
        const contract = CONTRACTS.find((item) => item.id === id);
        if (!contract) return previous;
        const progress = getContractProgress(previous, contract);
        if (progress < contract.targetEggs) return previous;
        showNotice(`Ordre livré : +${contract.reward} dorés`, "good");
        return {
          ...previous,
          goldenCores: previous.goldenCores + contract.reward,
          completedContracts: [...previous.completedContracts, id],
          activeContract: null,
        };
      });
    },
    [showNotice],
  );

  const activateBoost = useCallback(
    (kind: "revenue" | "hatchery") => {
      const price = kind === "revenue" ? 8 : 5;
      setGame((previous) => {
        if (!previous) return previous;
        if (previous.goldenCores < price) {
          showNotice("Noyaux dorés insuffisants", "warning");
          return previous;
        }
        const now = Date.now();
        showNotice(kind === "revenue" ? "Revenus ×10 pendant 60 s" : "Éclosion ×20 pendant 60 s", "good");
        return {
          ...previous,
          goldenCores: previous.goldenCores - price,
          boosts: {
            ...previous.boosts,
            [kind === "revenue" ? "revenueUntil" : "hatcheryUntil"]:
              Math.max(
                now,
                kind === "revenue"
                  ? previous.boosts.revenueUntil
                  : previous.boosts.hatcheryUntil,
              ) + 60_000,
          },
        };
      });
    },
    [showNotice],
  );

  const collectDrone = useCallback(
    (drone: Drone) => {
      if (!gameRef.current) return;
      setDrones((current) => current.filter((item) => item.id !== drone.id));
      setGame((previous) => {
        if (!previous) return previous;
        const currentStats = computeStats(previous);
        const multiplier = 1 + previous.epic.droneTraining * 0.25;
        if (drone.elite && Math.random() < 0.45) {
          const gold = Math.max(1, Math.floor(3 * multiplier));
          showNotice(`Drone d'élite : +${gold} dorés`, "good");
          return { ...previous, goldenCores: previous.goldenCores + gold };
        }
        const reward = Math.max(
          75,
          (currentStats.incomePerSecond * (drone.elite ? 180 : 35) + currentStats.farmValue * 0.002) *
            multiplier,
        );
        showNotice(`Drone intercepté : +${formatNumber(reward)} crédits`, "good");
        return {
          ...previous,
          cash: previous.cash + reward,
          lifetimeEarnings: previous.lifetimeEarnings + reward,
          runEarnings: previous.runEarnings + reward,
        };
      });
    },
    [showNotice],
  );

  const resetSave = useCallback(() => {
    const confirmed = window.confirm("Réinitialiser définitivement toute la progression ?");
    if (!confirmed) return;
    const fresh = createInitialState(Date.now());
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    setGame(fresh);
    setActiveTab("farm");
    showNotice("Nouvelle exploitation créée", "neutral");
  }, [showNotice]);

  if (!game || !stats) {
    return (
      <main className="loading-screen">
        <div className="loading-orb" />
        <p>Initialisation de la colonie…</p>
      </main>
    );
  }

  const activeContract = getActiveContract(game);
  const currentEgg = EGG_TIERS[game.currentEgg];
  const chickensShown = Math.min(28, Math.max(4, Math.ceil(stats.habitatFullness * 28)));

  return (
    <main
      className="game"
      style={
        {
          "--egg-accent": currentEgg.accent,
          "--egg-glow": currentEgg.glow,
        } as React.CSSProperties
      }
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◉</span>
          <div>
            <strong>ORBITAL HATCHERY</strong>
            <small>{currentEgg.name}</small>
          </div>
        </div>
        <div className="resource-strip">
          <Resource icon="¤" value={formatNumber(game.cash)} label="crédits" />
          <Resource icon="◆" value={formatNumber(game.goldenCores, 0)} label="dorés" gold />
          <Resource icon="✦" value={formatNumber(game.soulCores, 0)} label="âmes" soul />
        </div>
      </header>

      <section className="farm-stage">
        <div className="space-haze" />
        <div className="planet planet-one" />
        <div className="planet planet-two" />
        <div className="stars stars-a" />
        <div className="stars stars-b" />

        <div className="farm-summary glass-card">
          <div className="summary-heading">
            <div className="egg-mini"><span>◉</span></div>
            <div>
              <span>Valeur de la ferme</span>
              <strong>{formatNumber(stats.farmValue)} ¤</strong>
            </div>
          </div>
          <StatBar
            label="Habitats"
            value={`${formatNumber(game.chickens, 0)} / ${formatNumber(stats.habitatCapacity, 0)}`}
            progress={stats.habitatFullness}
            warning={stats.habitatFullness > 0.92}
          />
          <StatBar
            label="Transport"
            value={`${formatNumber(stats.shippedPerSecond)}/s`}
            progress={stats.shippingUsage}
            warning={stats.shippingUsage > 0.92}
          />
          <div className="summary-row">
            <span>Revenus</span>
            <strong>{formatNumber(stats.incomePerSecond)} ¤/s</strong>
          </div>
          <div className="summary-row">
            <span>Valeur unitaire</span>
            <strong>{formatNumber(stats.eggValue)} ¤</strong>
          </div>
        </div>

        <button
          className={`egg-upgrade-card glass-card ${stats.canUpgradeEgg ? "available" : ""}`}
          onClick={upgradeEgg}
          disabled={!stats.nextEgg}
          aria-label="Améliorer le noyau produit"
        >
          <span className="upgrade-label">PROCHAIN NOYAU</span>
          {stats.nextEgg ? (
            <>
              <strong>{stats.nextEgg.name}</strong>
              <div className="upgrade-progress">
                <span style={{ width: `${clamp(stats.farmValue / currentEgg.unlockValue, 0, 1) * 100}%` }} />
              </div>
              <small>
                {stats.canUpgradeEgg
                  ? "Touchez pour lancer la nouvelle ferme"
                  : `${formatNumber(stats.farmValue)} / ${formatNumber(currentEgg.unlockValue)} ¤`}
              </small>
            </>
          ) : (
            <>
              <strong>Palier maximal</strong>
              <small>La singularité est stabilisée.</small>
            </>
          )}
        </button>

        <div className="farm-ground">
          <div className="ridge ridge-back" />
          <div className="ridge ridge-front" />
          <div className="road">
            {[0, 1, 2].map((slot) => (
              <div
                className="vehicle-sprite"
                key={slot}
                style={{ animationDelay: `${slot * -3.2}s`, animationDuration: `${10 - slot}s` }}
                title={VEHICLES[game.vehicles[slot]].name}
              >
                <span>{VEHICLES[game.vehicles[slot]].icon}</span>
              </div>
            ))}
          </div>

          <div className="habitat-grid">
            {game.habitats.map((level, slot) => (
              <button
                key={slot}
                className={`habitat habitat-${level}`}
                onClick={() => {
                  setActiveTab("habitats");
                  window.setTimeout(() => document.querySelector(`#habitat-${slot}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
                }}
                title={HABITATS[level].name}
              >
                <span className="habitat-icon">{HABITATS[level].icon}</span>
                <span className="habitat-light" />
              </button>
            ))}
          </div>

          <div className="creature-field" aria-hidden="true">
            {Array.from({ length: chickensShown }, (_, index) => (
              <span
                key={index}
                className={`creature ${holding ? "running" : ""}`}
                style={{
                  left: `${7 + ((index * 31) % 86)}%`,
                  top: `${20 + ((index * 47) % 67)}%`,
                  animationDelay: `${(index % 9) * -0.19}s`,
                  transform: `scale(${0.72 + (index % 5) * 0.08})`,
                }}
              >
                ●<i>›</i>
              </span>
            ))}
          </div>
        </div>

        {drones.map((drone) => (
          <button
            key={drone.id}
            className={`drone ${drone.elite ? "elite" : ""} ${drone.direction < 0 ? "reverse" : ""}`}
            style={{ top: `${drone.top}%`, animationDuration: `${drone.duration}s` }}
            onClick={() => collectDrone(drone)}
            aria-label="Intercepter le drone"
          >
            <span>⌁</span>
          </button>
        ))}

        <div className="hatch-control">
          <div className="running-bonus">
            <span>Bonus de course</span>
            <strong>×{stats.runningMultiplier.toFixed(2)}</strong>
            <div><i style={{ width: `${game.runningMeter * 100}%` }} /></div>
          </div>
          <button
            className={`hatch-button ${holding ? "pressed" : ""}`}
            onPointerDown={(event: React.PointerEvent<HTMLButtonElement>) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setHolding(true);
            }}
            onPointerUp={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
            onLostPointerCapture={() => setHolding(false)}
            onContextMenu={(event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault()}
          >
            <span className="hatch-ring" />
            <span className="hatch-icon">●<i>›</i></span>
            <strong>MAINTENIR</strong>
            <small>pour faire éclore</small>
          </button>
        </div>

        <div className="boost-stack">
          <BoostButton
            icon="×10"
            label="Revenus"
            activeUntil={game.boosts.revenueUntil}
            price={8}
            onClick={() => activateBoost("revenue")}
          />
          <BoostButton
            icon="×20"
            label="Éclosion"
            activeUntil={game.boosts.hatcheryUntil}
            price={5}
            onClick={() => activateBoost("hatchery")}
          />
        </div>
      </section>

      <section className="control-deck">
        <nav className="tab-bar" aria-label="Navigation du jeu">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={activeTab === item.id ? "active" : ""}
              onClick={() => setActiveTab(item.id)}
            >
              <span>{item.icon}</span>
              <small>{item.label}</small>
              {item.id === "missions" && getClaimableCount(game) > 0 ? (
                <i>{getClaimableCount(game)}</i>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="deck-content">
          {activeTab === "farm" && (
            <FarmPanel game={game} stats={stats} activeContract={activeContract} />
          )}

          {activeTab === "research" && (
            <Panel title="Laboratoire" subtitle="Les recherches communes sont réinitialisées lors d'un changement de noyau.">
              <div className="tier-list">
                {[1, 2, 3, 4].map((tier) => (
                  <section className="research-tier" key={tier}>
                    <div className="tier-heading"><span>PALIER {tier}</span><i /></div>
                    <div className="shop-grid">
                      {RESEARCH.filter((item) => item.tier === tier).map((item) => {
                        const level = game.research[item.id];
                        const cost = getResearchCost(game, item);
                        const maxed = level >= item.maxLevel;
                        return (
                          <ShopCard
                            key={item.id}
                            icon={item.icon}
                            name={item.name}
                            description={item.description}
                            level={`${level}/${item.maxLevel}`}
                            price={maxed ? "MAX" : `${formatNumber(cost)} ¤`}
                            disabled={!maxed && game.cash < cost}
                            maxed={maxed}
                            onClick={() => buyResearch(item.id)}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>
            </Panel>
          )}

          {activeTab === "habitats" && (
            <Panel title="Habitats" subtitle="Agrandis la colonie pour permettre à davantage de créatures de produire.">
              <div className="shop-grid structures-grid">
                {game.habitats.map((level, slot) => {
                  const current = HABITATS[level];
                  const next = HABITATS[level + 1];
                  const cost = next ? getPurchaseCost(next.cost, game) : 0;
                  return (
                    <ShopCard
                      key={slot}
                      id={`habitat-${slot}`}
                      icon={current.icon}
                      name={`Habitat ${slot + 1} · ${current.name}`}
                      description={`Capacité actuelle : ${formatNumber(current.capacity, 0)} créatures.`}
                      level={`Niv. ${level + 1}`}
                      price={next ? `${formatNumber(cost)} ¤` : "MAX"}
                      disabled={Boolean(next && game.cash < cost)}
                      maxed={!next}
                      nextText={next ? `Prochain : ${next.name} · ${formatNumber(next.capacity, 0)}` : "Habitat maximal"}
                      onClick={() => upgradeHabitat(slot)}
                    />
                  );
                })}
              </div>
            </Panel>
          )}

          {activeTab === "transport" && (
            <Panel title="Transport" subtitle="La production excédentaire est perdue si la flotte ne peut pas tout expédier.">
              <div className="shop-grid structures-grid">
                {game.vehicles.map((level, slot) => {
                  const current = VEHICLES[level];
                  const next = VEHICLES[level + 1];
                  const cost = next ? getPurchaseCost(next.cost, game) : 0;
                  return (
                    <ShopCard
                      key={slot}
                      icon={current.icon}
                      name={`Ligne ${slot + 1} · ${current.name}`}
                      description={`Débit actuel : ${formatNumber(current.rate)} noyaux/s.`}
                      level={`Niv. ${level + 1}`}
                      price={next ? `${formatNumber(cost)} ¤` : "MAX"}
                      disabled={Boolean(next && game.cash < cost)}
                      maxed={!next}
                      nextText={next ? `Prochain : ${next.name} · ${formatNumber(next.rate)}/s` : "Flotte maximale"}
                      onClick={() => upgradeVehicle(slot)}
                    />
                  );
                })}
              </div>
            </Panel>
          )}

          {activeTab === "missions" && (
            <Panel title="Missions & ordres" subtitle="Accomplis des objectifs pour gagner des Noyaux dorés permanents.">
              <div className="section-split">
                <section>
                  <div className="section-title"><span>MISSIONS</span><i /></div>
                  <div className="mission-list">
                    {MISSIONS.map((mission) => {
                      const progress = getMissionProgress(game, mission);
                      const claimed = game.claimedMissions.includes(mission.id);
                      const complete = progress >= mission.target;
                      return (
                        <MissionCard
                          key={mission.id}
                          title={mission.name}
                          description={mission.description}
                          progress={progress}
                          target={mission.target}
                          reward={mission.reward}
                          complete={complete}
                          claimed={claimed}
                          onClaim={() => claimMission(mission.id)}
                        />
                      );
                    })}
                  </div>
                </section>
                <section>
                  <div className="section-title"><span>ORDRES LIMITÉS</span><i /></div>
                  <div className="mission-list">
                    {CONTRACTS.map((contract) => {
                      const active = game.activeContract?.id === contract.id;
                      const completed = game.completedContracts.includes(contract.id);
                      const progress = active ? getContractProgress(game, contract) : 0;
                      const deadline = active
                        ? game.activeContract!.startedAt + contract.durationSeconds * 1000
                        : 0;
                      return (
                        <ContractCard
                          key={contract.id}
                          contract={contract}
                          active={active}
                          completed={completed}
                          blocked={Boolean(game.activeContract && !active)}
                          progress={progress}
                          deadline={deadline}
                          onStart={() => startContract(contract.id)}
                          onClaim={() => claimContract(contract.id)}
                        />
                      );
                    })}
                  </div>
                </section>
              </div>
            </Panel>
          )}

          {activeTab === "prestige" && (
            <Panel title="Prestige" subtitle="Recommence depuis le noyau standard pour obtenir un multiplicateur permanent.">
              <div className="prestige-layout">
                <section className="prestige-card">
                  <div className="soul-orb">✦</div>
                  <span>GAIN DE PRESTIGE</span>
                  <strong>+{formatNumber(stats.prestigeReward, 0)}</strong>
                  <small>Noyaux d'âme</small>
                  <p>
                    Bonus actuel : <b>×{(1 + game.soulCores * 0.05 * (1 + game.epic.soulPower * 0.2)).toFixed(2)}</b> sur la valeur des noyaux.
                  </p>
                  <button className="prestige-button" onClick={prestige} disabled={stats.prestigeReward <= 0}>
                    PRESTIGE ET RECOMMENCER
                  </button>
                </section>
                <section className="epic-section">
                  <div className="section-title"><span>RECHERCHES ÉPIQUES</span><i /></div>
                  <div className="shop-grid epic-grid">
                    {EPIC_RESEARCH.map((item) => {
                      const level = game.epic[item.id];
                      const cost = getEpicCost(game, item);
                      const maxed = level >= item.maxLevel;
                      return (
                        <ShopCard
                          key={item.id}
                          icon={item.icon}
                          name={item.name}
                          description={item.description}
                          level={`${level}/${item.maxLevel}`}
                          price={maxed ? "MAX" : `${cost} ◆`}
                          disabled={!maxed && game.goldenCores < cost}
                          maxed={maxed}
                          onClick={() => buyEpic(item.id)}
                          epic
                        />
                      );
                    })}
                  </div>
                </section>
              </div>
              <button className="reset-button" onClick={resetSave}>Réinitialiser la sauvegarde</button>
            </Panel>
          )}
        </div>
      </section>

      {offlineReport ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Progression hors ligne">
          <div className="offline-modal glass-card">
            <div className="offline-icon">◐</div>
            <span>RETOUR À LA COLONIE</span>
            <h2>La ferme a continué sans toi</h2>
            <strong>+{formatNumber(offlineReport.earned)} ¤</strong>
            <p>{formatDuration(offlineReport.seconds)} de production hors ligne comptabilisée.</p>
            <button onClick={() => setOfflineReport(null)}>RÉCUPÉRER</button>
          </div>
        </div>
      ) : null}

      {notice ? <div className={`toast ${notice.tone ?? "neutral"}`}>{notice.text}</div> : null}
    </main>
  );
}

function Resource({ icon, value, label, gold, soul }: { icon: string; value: string; label: string; gold?: boolean; soul?: boolean }) {
  return (
    <div className={`resource ${gold ? "gold" : ""} ${soul ? "soul" : ""}`}>
      <span>{icon}</span>
      <div><strong>{value}</strong><small>{label}</small></div>
    </div>
  );
}

function StatBar({ label, value, progress, warning }: { label: string; value: string; progress: number; warning?: boolean }) {
  return (
    <div className="stat-bar">
      <div><span>{label}</span><strong>{value}</strong></div>
      <div className={warning ? "warning" : ""}><i style={{ width: `${clamp(progress, 0, 1) * 100}%` }} /></div>
    </div>
  );
}

function BoostButton({ icon, label, activeUntil, price, onClick }: { icon: string; label: string; activeUntil: number; price: number; onClick: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(interval);
  }, []);
  const active = activeUntil > now;
  return (
    <button className={`boost-button ${active ? "active" : ""}`} onClick={onClick}>
      <strong>{icon}</strong>
      <span>{label}</span>
      <small>{active ? formatDuration((activeUntil - now) / 1000) : `${price} ◆`}</small>
    </button>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div><h2>{title}</h2><p>{subtitle}</p></div>
      </div>
      {children}
    </div>
  );
}

function ShopCard({ id, icon, name, description, level, price, disabled, maxed, nextText, onClick, epic }: {
  id?: string;
  icon: string;
  name: string;
  description: string;
  level: string;
  price: string;
  disabled?: boolean;
  maxed?: boolean;
  nextText?: string;
  onClick: () => void;
  epic?: boolean;
}) {
  return (
    <article id={id} className={`shop-card ${maxed ? "maxed" : ""} ${epic ? "epic" : ""}`}>
      <div className="shop-icon">{icon}</div>
      <div className="shop-copy">
        <div><h3>{name}</h3><span>{level}</span></div>
        <p>{description}</p>
        {nextText ? <small>{nextText}</small> : null}
      </div>
      <button onClick={onClick} disabled={disabled || maxed}>{price}</button>
    </article>
  );
}

function FarmPanel({ game, stats, activeContract }: { game: GameState; stats: ReturnType<typeof computeStats>; activeContract: (typeof CONTRACTS)[number] | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(interval);
  }, []);
  const contractProgress = activeContract ? getContractProgress(game, activeContract) : 0;
  const deadline = activeContract && game.activeContract
    ? game.activeContract.startedAt + activeContract.durationSeconds * 1_000
    : 0;

  return (
    <Panel title="Centre de contrôle" subtitle="Surveille les goulots d'étranglement et optimise la ferme.">
      <div className="dashboard-grid">
        <DashboardCard icon="●›" label="Population" value={formatNumber(game.chickens, 0)} detail={`${(stats.habitatFullness * 100).toFixed(0)} % de la capacité`} />
        <DashboardCard icon="◌" label="Production" value={`${formatNumber(stats.layingRate)}/s`} detail={stats.layingRate > stats.shippingCapacity ? "Transport saturé" : "Flux stable"} warn={stats.layingRate > stats.shippingCapacity} />
        <DashboardCard icon="➤" label="Expédition" value={`${formatNumber(stats.shippedPerSecond)}/s`} detail={`${formatNumber(game.eggsShipped, 0)} au total`} />
        <DashboardCard icon="◐" label="Hors ligne" value={`${stats.siloHours.toFixed(1)} h`} detail={`${(stats.offlineEfficiency * 100).toFixed(0)} % d'efficacité`} />
      </div>
      {activeContract ? (
        <div className="active-order">
          <div>
            <span>ORDRE ACTIF</span>
            <strong>{activeContract.name}</strong>
            <small>{formatNumber(contractProgress, 0)} / {formatNumber(activeContract.targetEggs, 0)} noyaux</small>
          </div>
          <div className="order-progress"><i style={{ width: `${clamp(contractProgress / activeContract.targetEggs, 0, 1) * 100}%` }} /></div>
          <b>{formatDuration((deadline - now) / 1000)}</b>
        </div>
      ) : (
        <div className="active-order empty"><span>Aucun ordre actif</span><small>Retrouve les contrats dans l'onglet Missions.</small></div>
      )}
    </Panel>
  );
}

function DashboardCard({ icon, label, value, detail, warn }: { icon: string; label: string; value: string; detail: string; warn?: boolean }) {
  return (
    <article className={`dashboard-card ${warn ? "warn" : ""}`}>
      <span>{icon}</span>
      <div><small>{label}</small><strong>{value}</strong><p>{detail}</p></div>
    </article>
  );
}

function MissionCard({ title, description, progress, target, reward, complete, claimed, onClaim }: {
  title: string;
  description: string;
  progress: number;
  target: number;
  reward: number;
  complete: boolean;
  claimed: boolean;
  onClaim: () => void;
}) {
  return (
    <article className={`mission-card ${complete ? "complete" : ""} ${claimed ? "claimed" : ""}`}>
      <div className="mission-check">{claimed ? "✓" : complete ? "!" : "○"}</div>
      <div className="mission-copy">
        <div><h3>{title}</h3><span>+{reward} ◆</span></div>
        <p>{description}</p>
        <div className="mission-progress"><i style={{ width: `${clamp(progress / target, 0, 1) * 100}%` }} /></div>
        <small>{formatNumber(Math.min(progress, target), 0)} / {formatNumber(target, 0)}</small>
      </div>
      <button onClick={onClaim} disabled={!complete || claimed}>{claimed ? "OBTENU" : complete ? "RÉCUPÉRER" : "EN COURS"}</button>
    </article>
  );
}

function ContractCard({ contract, active, completed, blocked, progress, deadline, onStart, onClaim }: {
  contract: (typeof CONTRACTS)[number];
  active: boolean;
  completed: boolean;
  blocked: boolean;
  progress: number;
  deadline: number;
  onStart: () => void;
  onClaim: () => void;
}) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(interval);
  }, [active]);
  const complete = active && progress >= contract.targetEggs;
  return (
    <article className={`mission-card contract ${active ? "active" : ""} ${completed ? "claimed" : ""}`}>
      <div className="mission-check">{completed ? "✓" : "⌁"}</div>
      <div className="mission-copy">
        <div><h3>{contract.name}</h3><span>+{contract.reward} ◆</span></div>
        <p>{contract.description}</p>
        <div className="contract-meta"><span>{formatNumber(contract.targetEggs, 0)} noyaux</span><span>{active ? formatDuration((deadline - now) / 1000) : formatDuration(contract.durationSeconds)}</span></div>
        {active ? <div className="mission-progress"><i style={{ width: `${clamp(progress / contract.targetEggs, 0, 1) * 100}%` }} /></div> : null}
      </div>
      <button
        onClick={complete ? onClaim : onStart}
        disabled={completed || blocked || (active && !complete)}
      >
        {completed ? "TERMINÉ" : complete ? "LIVRER" : active ? "EN COURS" : blocked ? "BLOQUÉ" : "ACCEPTER"}
      </button>
    </article>
  );
}

function getClaimableCount(game: GameState) {
  const missions = MISSIONS.filter(
    (mission) => !game.claimedMissions.includes(mission.id) && getMissionProgress(game, mission) >= mission.target,
  ).length;
  const contract = getActiveContract(game);
  const contractReady = contract && getContractProgress(game, contract) >= contract.targetEggs ? 1 : 0;
  return missions + contractReady;
}
