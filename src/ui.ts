/**
 * Interactive UI prompts using @inquirer/prompts
 */

import { search, select } from "@inquirer/prompts";
import type { Channel } from "./api.js";

let getChannelTypeIcon = (type: number): string => {
  switch (type) {
    case 0:
      return "#";
    case 2:
      return "🔊";
    case 4:
      return "📁";
    case 5:
      return "📢";
    case 13:
      return "🎭";
    case 15:
      return "💬";
    default:
      return "?";
  }
};

export let getChannelSelectConfig = (channels: Channel[]) => {
  let choices = channels.map((channel) => ({
    name: `${getChannelTypeIcon(channel.type)} ${channel.name}`,
    value: channel.id,
  }));

  return {
    message: "Select a channel:",
    source: async (input: string | undefined) => {
      if (!input) return choices;
      let lower = input.toLowerCase();
      return choices.filter((c) => c.name.toLowerCase().includes(lower));
    },
  };
};

export let promptChannelSelect = (channels: Channel[]) => {
  return search(getChannelSelectConfig(channels));
};

export type MenuAction = "view" | "change" | "exit";

export let mainMenuConfig = {
  message: "What would you like to do?",
  choices: [
    { name: "View permissions", value: "view" as MenuAction },
    { name: "Change channel", value: "change" as MenuAction },
    { name: "Exit", value: "exit" as MenuAction },
  ],
};

export let promptMainMenu = () => {
  return select<MenuAction>(mainMenuConfig);
};
