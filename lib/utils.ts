import { interviewCovers, mappings } from "@/constants";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const techIconBaseURL = "https://cdn.jsdelivr.net/gh/devicons/devicon/icons";

const normalizeTechName = (tech: string) => {
  const key = tech.toLowerCase().replace(/\.js$/, "").replace(/\s+/g, "");
  return mappings[key as keyof typeof mappings];
};

// ponytail: per-instance memo of icon existence; resets on cold start, fine for a small fixed icon set.
const iconExists = new Map<string, Promise<boolean>>();

const checkIconExists = (url: string) => {
  if (!iconExists.has(url)) {
    iconExists.set(
      url,
      fetch(url, { method: "HEAD" })
        .then((res) => res.ok)
        .catch(() => false)
    );
  }
  return iconExists.get(url)!;
};

export const getTechLogos = async (techArray: string[]) => {
  return Promise.all(
    techArray.map(async (tech) => {
      const normalized = normalizeTechName(tech);
      // Unknown tech: don't request ".../undefined/undefined-original.svg".
      if (!normalized) return { tech, url: "/tech.svg" };

      const url = `${techIconBaseURL}/${normalized}/${normalized}-original.svg`;
      return { tech, url: (await checkIconExists(url)) ? url : "/tech.svg" };
    })
  );
};

export const getRandomInterviewCover = () => {
  const randomIndex = Math.floor(Math.random() * interviewCovers.length);
  return `/covers${interviewCovers[randomIndex]}`;
};

// The stored cover, or a stable one derived from the id for older interviews.
export const getInterviewCover = (interview: { id: string; coverImage?: string }) => {
  if (interview.coverImage) return interview.coverImage;
  const hash = [...interview.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return `/covers${interviewCovers[hash % interviewCovers.length]}`;
};

// "technical" / "mixed-ish" / "Behavioral" -> "Technical" / "Mixed" / "Behavioral"
export const normalizeInterviewType = (type: string) => {
  if (/mix/i.test(type)) return "Mixed";
  if (/behav/i.test(type)) return "Behavioral";
  if (/tech/i.test(type)) return "Technical";
  return type;
};
