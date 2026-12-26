import type { Profile } from "../types/content";

export const PROFILE_DATA: Profile = {
  name: "Dexter Smith",
  role: "Software engineering student",
  photo: "/images/profile/headshot.jpeg",

  heroBio:
    "Hi, I’m Dexter! I study Software Engineering at the University of Southampton, build web apps and make indie games under Dexo Games.",

  facts: [
    {
      title: "University of Southampton",
      text: "MEng Software Engineering, expected 2028. First in both years so far (75% and 74%).",
      href: "#about",
      background: "var(--red)",
      ink: "#fff",
    },
    {
      title: "Mobile Games",
      text: "Shipped many mobile games to iOS and Android. Now making Pub Team Manager.",
      href: "#games",
      background: "var(--black)",
      ink: "var(--bone)",
    },
    {
      title: "Game Jams",
      text: "Won the Southampton Players’ Choice Award at Global Game Jam 2026.",
      href: "#featured",
      background: "var(--yellow)",
      ink: "var(--yellow-ink)",
    },
    {
      title: "Photography",
      text: "I do freelance photography as well as hobbyist street photography, all on Dexo Photos.",
      href: "https://photos.dexo.games/",
      background: "var(--teal)",
      ink: "#fff",
    },
  ],

  experienceDetails: [
    {
      title: "University coursework",
      text: "For my degree, I developed a query language for RDF files, built a chess bot in Python and got 90% in Artificial Intelligence. My third-year project uses story sifting and language models to generate conversations between a football manager and their players.",
    },
    {
      title: "Cisco work experience",
      text: "Cisco engineers mentored me while I developed a Python program that used nested recursion to sort large employee datasets into an organisational hierarchy and generate reporting statistics.",
    },
    {
      title: "Games and side projects",
      text: "During the 2020 lockdown I taught myself Unity and ended up shipping mobile games to iOS and Android. Most of what I know came from just doing it. I’m now writing the C# match simulation for Pub Team Manager, covering possession, tactics and how individual players perform.",
    },
    {
      title: "Game jams",
      text: "I always enjoy sharing my ideas with others and working together to make something I couldn’t make on my own. At Global Game Jam 2026, I helped program Damaskus in Godot and led much of the level design. Our team won the Southampton Players’ Choice Award.",
    },
  ],

  email: "dexogames@outlook.com",

  footerYear: 2026,
};
