// Writes src/icons/icons.generated.ts: the drawn icons that people can pick for items and place on a canvas.
// Run it after changing the lists:  node scripts/make-icons.mjs
import { writeFileSync } from "node:fs";
import * as lucide from "lucide-react";

const groups = {
  Work: "Briefcase BriefcaseBusiness Building Building2 Factory Store Warehouse Landmark Presentation Target Goal Trophy Award Medal Flag FlagTriangleRight Milestone ChartColumn ChartLine ChartPie ChartArea ChartGantt TrendingUp TrendingDown Kanban ListTodo ListChecks ClipboardList ClipboardCheck Clipboard NotebookPen Notebook StickyNote Handshake Megaphone Newspaper Signature Stamp Rocket Lightbulb",
  Files:
    "File FileText FileCode FileImage FileAudio FileVideo FileSpreadsheet FileArchive FileCheck Files Folder FolderOpen FolderKanban FolderGit2 Archive Inbox Paperclip Book BookOpen BookMarked Library Bookmark Tag Tags Table2 Database Printer ScrollText Quote",
  People:
    "User UserRound Users UsersRound UserCheck UserPlus UserCog Contact IdCard Baby PersonStanding Accessibility HeartHandshake Hand ThumbsUp ThumbsDown Smile Laugh Meh Frown Crown GraduationCap School Brain Footprints",
  Talk: "MessageCircle MessageSquare MessagesSquare Mail MailOpen Send Phone PhoneCall Video Mic Bell BellRing AtSign Hash Share2 Link Link2 Rss Podcast Radio Languages Voicemail Megaphone",
  Devices:
    "Monitor Laptop Smartphone Tablet Watch Tv Keyboard Mouse Printer Camera Headphones Speaker Gamepad2 Router Server ServerCog HardDrive Cpu MemoryStick Microchip Usb Battery BatteryCharging Plug Webcam Projector Drone",
  Building_software:
    "Code Code2 Terminal SquareTerminal Braces Binary Bug GitBranch GitCommitHorizontal GitMerge GitPullRequest GitFork Component Box Boxes Package PackageOpen Container Blocks Puzzle Layers Workflow Webhook Cable Regex Variable FlaskConical TestTube Hammer Wrench Settings Settings2 SlidersHorizontal Cog",
  Systems:
    "Cloud CloudUpload CloudDownload CloudCog Globe Earth Network Waypoints Share Radar Satellite SatelliteDish Wifi Antenna Gauge Activity Zap Power RefreshCw Repeat Shuffle ArrowLeftRight ArrowUpDown Split Merge Filter Funnel ListOrdered Timer Hourglass Clock Scale Bot Sparkles",
  Safety:
    "Shield ShieldCheck ShieldAlert Lock LockOpen Key KeyRound Fingerprint ScanFace Eye EyeOff BadgeCheck CircleAlert TriangleAlert OctagonAlert Siren LifeBuoy FireExtinguisher",
  Money:
    "Wallet CreditCard Banknote Coins PiggyBank Receipt ReceiptText Calculator Percent DollarSign IndianRupee Euro PoundSterling JapaneseYen Bitcoin ShoppingCart ShoppingBag ShoppingBasket Gift Ticket",
  Places:
    "House Hotel Hospital Church Castle Tent MapPin Map Compass Navigation Signpost Route Mountain MountainSnow Trees TreePalm Fence DoorOpen DoorClosed Bed Sofa Lamp Bath Armchair Refrigerator WashingMachine",
  Travel:
    "Car CarTaxiFront Bus TrainFront TramFront Bike Truck Plane PlaneTakeoff Ship Sailboat Anchor Fuel ParkingMeter Luggage Backpack Ambulance Tractor Forklift",
  Nature:
    "Sun Moon MoonStar Star CloudSun CloudRain CloudLightning Snowflake Umbrella Wind Droplet Droplets Flame Leaf Sprout Clover Flower Flower2 TreePine TreeDeciduous Shell Bird Cat Dog Fish Rabbit Squirrel Turtle Snail PawPrint",
  Food: "Utensils UtensilsCrossed ChefHat CookingPot Soup Salad Sandwich Pizza Croissant Cookie Cake CakeSlice IceCreamCone Candy Apple Banana Cherry Grape Citrus Carrot Wheat Egg Milk Coffee CupSoda Beer Wine Martini GlassWater",
  Health:
    "Heart HeartPulse Stethoscope Syringe Pill Tablets Thermometer Bandage Dumbbell Microscope Dna Ear Bone",
  Making:
    "Palette Brush PaintBucket Paintbrush Pencil PencilRuler PenTool Pen Highlighter Ruler Scissors Image Images Film Clapperboard Music Music2 Guitar Piano Drum Disc3 Crop Aperture Frame Shapes Type",
  Signs:
    "Check CircleCheck CircleX X Plus Minus Info CircleHelp Ban ArrowRight ArrowLeft ArrowUp ArrowDown ArrowUpRight MoveRight CornerDownRight RotateCcw Undo2 Infinity Asterisk Circle Square Triangle Diamond Hexagon Pentagon Octagon CircleDot Crosshair Pin MousePointer2 Play Pause SkipForward Search Trash2 Calendar CalendarDays CalendarCheck AlarmClock",
};
const extra = {
  House: "home",
  Database: "db store sql",
  Server: "host machine",
  Cloud: "sky internet",
  Globe: "web world internet browser",
  Users: "team people group",
  User: "person account",
  Zap: "bolt event lightning",
  Cog: "gear settings",
  Funnel: "filter",
  Smartphone: "mobile phone app ios android",
  Laptop: "computer client",
  Monitor: "desktop screen client",
  KeyRound: "secret password",
  Lock: "secure private",
  ListOrdered: "queue",
  Router: "gateway load balancer",
  Workflow: "process flow",
  Timer: "cron schedule",
  Clock: "time schedule",
  Flame: "fire hot",
  Trash2: "delete bin",
  Bot: "ai robot assistant",
  Sparkles: "ai magic",
  Mail: "email",
  Webhook: "callback",
  Gauge: "speed monitor dashboard",
  Activity: "health pulse monitor",
  Package: "parcel module",
  Container: "docker",
  Warehouse: "data warehouse",
  Brain: "ai model think",
};
const words = (n) => n.replace(/\d+$/, "").replace(/([a-z])([A-Z0-9])/g, "$1 $2");
const kebab = (n) =>
  n
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([a-z])(\d)/g, "$1-$2")
    .toLowerCase();
const seen = new Set(),
  used = [],
  missing = [];
const rows = Object.entries(groups).map(([g, list]) => [
  g.replace("_", " "),
  list.split(" ").filter((n) => {
    if (!Object.hasOwn(lucide, n)) {
      missing.push(n);
      return false;
    }
    if (seen.has(n)) return false;
    seen.add(n);
    used.push(n);
    return true;
  }),
]);
const text = `// Written by scripts/make-icons.mjs. Change the lists there.
import {
${used
  .reduce((lines, n) => {
    const last = lines[lines.length - 1];
    if (last && last.length + n.length < 150) lines[lines.length - 1] = `${last} ${n},`;
    else lines.push(`  ${n},`);
    return lines;
  }, [])
  .join("\n")}
  type LucideIcon,
} from "lucide-react";

/** Group, then [id, picture, words to find it by]. */
export const iconGroups: [string, [string, LucideIcon, string][]][] = [
${rows.map(([g, list]) => `  ["${g}", [${list.map((n) => `["${kebab(n)}", ${n}, "${`${words(n)}${extra[n] ? ` ${extra[n]}` : ""}`.toLowerCase()}"]`).join(", ")}]],`).join("\n")}
];
`;
writeFileSync(new URL("../src/icons/icons.generated.ts", import.meta.url), text);
console.log(`${used.length} icons in ${rows.length} groups. Not in lucide: ${missing.join(", ") || "none"}`);
