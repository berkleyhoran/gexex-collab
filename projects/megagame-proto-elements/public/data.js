// Materials and reactions copied verbatim from kdizzle's Prototype 0 (assets/materials/*.json,
// assets/reactions/core.json; comments dropped). Edit here to try new elements.
export const MATERIALS = [
 {
  "id": "air",
  "name": "Air",
  "empty": true,
  "phase": "gas",
  "color": "#cfe8ff",
  "alpha": 0,
  "density": 1.2,
  "heatCapacity": 0.3,
  "heatConductivity": 0.03,
  "ambientCoupling": 0.05
 },
 {
  "id": "bedrock",
  "name": "Bedrock",
  "phase": "solid",
  "color": "#2b2b33",
  "density": 3000,
  "heatCapacity": 3.0,
  "heatConductivity": 0.1,
  "anchor": true,
  "indestructible": true
 },
 {
  "id": "blastpowder",
  "name": "Blastpowder",
  "phase": "powder",
  "color": "#3b3b3b",
  "density": 1100,
  "heatCapacity": 1.0,
  "heatConductivity": 0.1,
  "hotbar": 8
 },
 {
  "id": "fire",
  "name": "Fire",
  "phase": "gas",
  "color": "#ffb030",
  "alpha": 0.7,
  "emission": 1.0,
  "density": 0.3,
  "heatCapacity": 0.3,
  "heatConductivity": 0.3,
  "spawnTemperature": 900,
  "heatSource": {
   "temperature": 900,
   "power": 30
  },
  "hotbar": 12
 },
 {
  "id": "ice",
  "name": "Ice",
  "phase": "solid",
  "color": "#bfe6f5",
  "alpha": 0.85,
  "density": 920,
  "meltingPoint": 0,
  "meltsInto": "water",
  "latentHeat": 5,
  "heatCapacity": 2.0,
  "heatConductivity": 0.3,
  "spawnTemperature": -15,
  "supportSpan": 3,
  "hotbar": 9
 },
 {
  "id": "iron",
  "name": "Iron",
  "phase": "solid",
  "color": "#b8bcc4",
  "density": 7800,
  "meltingPoint": 1538,
  "meltsInto": "molten_iron",
  "latentHeat": 200,
  "heatCapacity": 3.5,
  "heatConductivity": 0.9,
  "supportSpan": 10,
  "hotbar": 5
 },
 {
  "id": "lava",
  "name": "Lava",
  "phase": "liquid",
  "color": "#ff5a1f",
  "emission": 1.0,
  "density": 2700,
  "meltingPoint": 700,
  "freezesInto": "stone",
  "latentHeat": 50,
  "heatCapacity": 3.0,
  "heatConductivity": 0.1,
  "viscosity": 0.6,
  "spawnTemperature": 1200,
  "heatSource": {
   "temperature": 1150,
   "power": 12
  },
  "hotbar": 6
 },
 {
  "id": "levistone",
  "name": "Levistone",
  "phase": "solid",
  "color": "#7fe0d0",
  "emission": 0.35,
  "density": 2000,
  "lift": 12000,
  "heatCapacity": 2.0,
  "heatConductivity": 0.2,
  "supportSpan": 4,
  "hotbar": 7
 },
 {
  "id": "molten_iron",
  "name": "Molten Iron",
  "phase": "liquid",
  "color": "#ff8a2a",
  "emission": 0.9,
  "density": 7000,
  "meltingPoint": 1538,
  "freezesInto": "iron",
  "latentHeat": 200,
  "heatCapacity": 3.5,
  "heatConductivity": 0.4,
  "viscosity": 0.4,
  "spawnTemperature": 1750,
  "hotbar": 14
 },
 {
  "id": "obsidian",
  "name": "Obsidian",
  "phase": "solid",
  "color": "#241a33",
  "density": 2400,
  "meltingPoint": 1300,
  "meltsInto": "lava",
  "latentHeat": 40,
  "heatCapacity": 2.0,
  "heatConductivity": 0.15,
  "supportSpan": 3,
  "hotbar": 11
 },
 {
  "id": "quartz",
  "name": "Quartz",
  "phase": "solid",
  "color": "#efe6f7",
  "emission": 0.1,
  "density": 2650,
  "heatCapacity": 1.8,
  "heatConductivity": 0.35,
  "supportSpan": 3,
  "hotbar": 10
 },
 {
  "id": "sand",
  "name": "Sand",
  "phase": "powder",
  "color": "#d9c58a",
  "density": 1600,
  "heatCapacity": 1.5,
  "heatConductivity": 0.1,
  "hotbar": 4
 },
 {
  "id": "steam",
  "name": "Steam",
  "phase": "gas",
  "color": "#e8eef2",
  "alpha": 0.35,
  "density": 0.6,
  "boilingPoint": 100,
  "condensesInto": "water",
  "latentHeat": 25,
  "heatCapacity": 0.5,
  "heatConductivity": 0.01,
  "ambientCoupling": 0.005,
  "spawnTemperature": 140,
  "hotbar": 13
 },
 {
  "id": "stone",
  "name": "Stone",
  "phase": "solid",
  "color": "#8a8a8a",
  "density": 2600,
  "meltingPoint": 1300,
  "meltsInto": "lava",
  "latentHeat": 40,
  "heatCapacity": 2.0,
  "heatConductivity": 0.25,
  "supportSpan": 4,
  "hotbar": 1
 },
 {
  "id": "water",
  "name": "Water",
  "phase": "liquid",
  "color": "#3a78d8",
  "alpha": 0.6,
  "density": 1000,
  "meltingPoint": 0,
  "boilingPoint": 100,
  "freezesInto": "ice",
  "boilsInto": "steam",
  "latentHeat": 5,
  "heatCapacity": 4.0,
  "heatConductivity": 0.3,
  "hotbar": 3
 },
 {
  "id": "wood",
  "name": "Wood",
  "phase": "solid",
  "color": "#9c6b3c",
  "density": 600,
  "heatCapacity": 1.2,
  "heatConductivity": 0.05,
  "flammability": 0.5,
  "ignitionTemperature": 300,
  "burnsInto": "fire",
  "burnTemperature": 800,
  "burnTime": 10,
  "supportSpan": 6,
  "hotbar": 2
 }
]

export const REACTIONS = {
 "groups": {
  "@igniters": [
   "fire",
   "lava",
   "molten_iron"
  ]
 },
 "reactions": [
  {
   "materialA": "lava",
   "materialB": "water",
   "resultA": "obsidian",
   "resultB": "steam",
   "probability": 1000,
   "flags": "SYMMETRIC",
   "heat": 60
  },
  {
   "materialA": "molten_iron",
   "materialB": "water",
   "resultA": "iron",
   "resultB": "steam",
   "probability": 1000,
   "flags": "SYMMETRIC",
   "heat": 60
  },
  {
   "materialA": "lava",
   "materialB": "ice",
   "resultA": "UNCHANGED",
   "resultB": "water",
   "probability": 250,
   "flags": "SYMMETRIC"
  },
  {
   "materialA": "fire",
   "materialB": "water",
   "resultA": "steam",
   "resultB": "UNCHANGED",
   "probability": 1000,
   "flags": "SYMMETRIC"
  },
  {
   "materialA": "fire",
   "materialB": "ice",
   "resultA": "UNCHANGED",
   "resultB": "water",
   "probability": 40,
   "flags": "SYMMETRIC"
  },
  {
   "materialA": "fire",
   "materialB": "@flammable",
   "resultA": "UNCHANGED",
   "resultB": "UNCHANGED",
   "probability": 300,
   "heat": 60,
   "heatLimit": 900
  },
  {
   "materialA": "lava",
   "materialB": "@flammable",
   "resultA": "UNCHANGED",
   "resultB": "UNCHANGED",
   "probability": 200,
   "heat": 60,
   "heatLimit": 1150
  },
  {
   "materialA": "fire",
   "resultA": "EMPTY",
   "probability": 60,
   "flags": "SELF_ONLY"
  },
  {
   "materialA": "blastpowder",
   "resultA": "fire",
   "probability": 1000,
   "flags": "SELF_ONLY",
   "minTemperature": 180,
   "explosionRadius": 4
  },
  {
   "materialA": "blastpowder",
   "materialB": "@igniters",
   "resultA": "fire",
   "resultB": "UNCHANGED",
   "probability": 1000,
   "explosionRadius": 4
  }
 ]
}
