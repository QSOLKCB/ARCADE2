import {play} from "./session.js";
import * as simulation from "./sim.js";
import * as input from "./input.js";
import * as levels from "./levels.js";
import * as presentation from "./render.js";
import * as sound from "./sound.js";
import * as records from "./records.js";

play({simulation, input, levels, presentation, sound, records, lab:"iron-front"});
