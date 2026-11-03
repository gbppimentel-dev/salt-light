import { celebrate } from "@/lib/celebrations";
import { moveViewport } from "@/lib/viewport";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, Lock, Sparkles } from "lucide-react";
import RpgIcon from "./RpgIcon";
import { ActionButton, StatusNote } from "@/components/ui/Atelier";
import { getJobById, getSkillCost, SKILLS } from "@/lib/game-data";
import {
  activeJobBranch,
  canChangeJob,
  jobLineage,
  canLearn,
  progressionCatalog,
} from "@/lib/catalog";

export default function VocationStudio({ character, spoilers, onChangeJob, onUnlockSkill }) {
  const map = useRef(null);
  const catalog = progressionCatalog(character, spoilers);
  const [view, setView] = useState(character.current_job || "seeker"),
    [pending, setPending] = useState(null),
    [error, setError] = useState("");
  const job = getJobById(
    catalog.jobs.some((item) => item.id === view) ? view : character.current_job,
  );
  const eligible = canChangeJob(job, character);
  const branch = activeJobBranch(character);
  const differentBranch = branch && job.id !== "seeker" && jobLineage(job.id)[1]?.id !== branch;
  const current = character.current_job === job.id;
  const skills = SKILLS.filter((skill) => skill.jobId === job.id);
  const visibleJobs = catalog.jobs.map((item) => item.id).join(",");
  function centerJob(id, behavior = "instant") {
    const viewport = map.current;
    const target = viewport?.querySelector(`[data-job="${CSS.escape(id)}"]`);
    if (!target) return;
    const node = target.getBoundingClientRect(),
      bounds = viewport.getBoundingClientRect();
    viewport.scrollTo({
      left: viewport.scrollLeft + node.left - bounds.left - (viewport.clientWidth - node.width) / 2,
      top: viewport.scrollTop + node.top - bounds.top - (viewport.clientHeight - node.height) / 2,
      behavior,
    });
  }
  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => centerJob(job.id));
    const observer = new ResizeObserver(() => centerJob(job.id));
    if (map.current) observer.observe(map.current);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [job.id, visibleJobs]);
  function selectJob(id) {
    setView(id);
    requestAnimationFrame(() =>
      moveViewport(document.getElementById("job-details"), { nearest: true, extra: 80 }),
    );
  }
  async function run(id, action, message) {
    if (pending) return;
    setPending(id);
    setError("");
    try {
      await action();
      const skill = SKILLS.find((item) => item.id === id);
      celebrate({
        kind: skill ? "skill" : "job",
        label: skill ? "SKILL LEARNED" : "JOB EVOLVED",
        title: skill?.name || job.name,
        art: skill?.icon || job.icon,
        description: message,
      });
    } catch (failure) {
      setError(failure.message || "That change couldn’t be saved.");
    } finally {
      setPending(null);
    }
  }
  return (
    <section className="vocation-studio" id="vocation">
      <div className="folio-heading">
        <div>
          <p className="atelier-eyebrow">The Calling & the Craft</p>
          <h2>Find Your Path</h2>
        </div>
        <span className="skill-point-purse">
          <Sparkles size={14} />
          <strong>{character.skill_points || 0}</strong> SP
        </span>
      </div>
      <div className="job-studio-overview">
        <div className="job-studio-map">
          <div className="job-map-heading">
            <span>
              <span className="job-map-dot" /> Your Job Tree
            </span>
            <button
              type="button"
              onClick={() => {
                centerJob(
                  character.current_job,
                  window.matchMedia("(prefers-reduced-motion:reduce)").matches
                    ? "instant"
                    : "smooth",
                );
                setView(character.current_job);
                map.current?.querySelector('[data-current="true"]')?.focus({ preventScroll: true });
              }}
            >
              Find My Job
            </button>
          </div>
          <div ref={map} className="job-path-map" aria-label="Job evolution tree" tabIndex={0}>
            {catalog.jobs
              .filter(
                (item) =>
                  !item.requiredJob ||
                  !catalog.jobs.some((parent) => parent.id === item.requiredJob),
              )
              .map((root) => {
                function node(item) {
                  const children = catalog.jobs.filter((child) => child.requiredJob === item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        data-job={item.id}
                        data-current={character.current_job === item.id}
                        data-selected={job.id === item.id}
                        data-locked={!catalog.available.includes(item)}
                        aria-pressed={job.id === item.id}
                        aria-label={`${item.name}, level ${item.requiredLevel}${item.requiredJob ? `, evolves from ${getJobById(item.requiredJob).name}` : ""}`}
                        onClick={() => selectJob(item.id)}
                      >
                        <RpgIcon src={item.icon} size={30} />
                        <span>
                          <strong>{item.name}</strong>
                          <small>
                            {character.current_job === item.id
                              ? "CURRENT JOB"
                              : `Level ${item.requiredLevel}`}
                          </small>
                        </span>
                        {!catalog.available.includes(item) && <Lock size={10} aria-hidden="true" />}
                      </button>
                      {children.length > 0 && <ul>{children.map(node)}</ul>}
                    </li>
                  );
                }
                return <ul key={root.id}>{node(root)}</ul>;
              })}
          </div>
        </div>
        <div className="vocation-detail" id="job-details" key={job.id}>
          <div className="job-breadcrumb">
            {jobLineage(job.id).map((step, index) => (
              <span key={step.id}>
                {index > 0 && <ArrowRight size={12} />}
                <RpgIcon src={step.icon} size={22} />
                {step.name}
              </span>
            ))}
          </div>
          <div className="job-summary">
            <div className="vocation-banner">
              <div className="vocation-crest">
                <RpgIcon src={job.icon} size={83} />
                <span>Tier {job.tier}</span>
              </div>
              <div>
                <p className="atelier-eyebrow">
                  {current ? "Your Calling" : eligible ? "A Door Is Open" : "On the Horizon"}
                </p>
                <h3>{job.name}</h3>
                <p>{job.description}</p>
              </div>
            </div>
            <ul className="vocation-bonuses">
              {job.bonuses.map((bonus) => (
                <li key={bonus}>
                  <Check size={12} />
                  {bonus}
                </li>
              ))}
            </ul>
            {!current && (
              <div className="vocation-switch">
                <p>
                  {differentBranch
                    ? `Your ${getJobById(branch).name} branch has its own connected upgrades.`
                    : eligible
                      ? "Learned skills and compatible equipment stay with you."
                      : `Requires level ${job.requiredLevel}${job.requiredJob ? ` and the ${getJobById(job.requiredJob).name} path` : ""}.`}
                </p>
                <ActionButton
                  icon={eligible ? ArrowRight : Lock}
                  pending={pending === job.id}
                  disabled={!eligible || Boolean(pending)}
                  onClick={() =>
                    run(job.id, () => onChangeJob(job.id), `You’re now a ${job.name}.`)
                  }
                >
                  {eligible
                    ? "Follow This Path"
                    : differentBranch
                      ? "Different Job Branch"
                      : character.level < job.requiredLevel
                        ? `Level ${job.requiredLevel} Required`
                        : `Requires ${getJobById(job.requiredJob).name}`}
                </ActionButton>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="vocation-workbench" key={job.id}>
        <div className="vocation-skills-heading">
          <span>Make It Your Own</span>
          <p>Skills stay active across jobs.</p>
        </div>
        <div className="vocation-skills">
          {skills.map((skill) => {
            const learned = character.unlocked_skills?.includes(skill.id),
              cost = getSkillCost(skill, character.current_job),
              allowed = canLearn(skill, character);
            return (
              <article key={skill.id} className="vocation-skill" data-learned={learned}>
                <RpgIcon src={skill.icon} size={43} />
                <div>
                  <h4>{skill.name}</h4>
                  <p>{skill.description}</p>
                  <span>
                    {getJobById(skill.jobId).name}
                    {cost !== skill.cost && (
                      <>
                        {" "}
                        · <s>{skill.cost} SP</s> {cost} SP with Sage
                      </>
                    )}
                  </span>
                </div>
                {learned ? (
                  <span className="skill-learned">
                    <Check size={14} />
                    Learned
                  </span>
                ) : (
                  <ActionButton
                    className="quiet"
                    icon={allowed ? Sparkles : Lock}
                    pending={pending === skill.id}
                    disabled={!allowed || Boolean(pending)}
                    onClick={() =>
                      run(
                        skill.id,
                        () => onUnlockSkill({ skillId: skill.id }),
                        `${skill.name} is now part of your journey.`,
                      )
                    }
                  >
                    {cost} SP
                  </ActionButton>
                )}
              </article>
            );
          })}
        </div>
      </div>
      <StatusNote error onDismiss={() => setError("")}>
        {error}
      </StatusNote>
    </section>
  );
}
