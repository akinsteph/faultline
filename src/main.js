import "./styles.css";
import "./font.css";
import { initCore } from "./app.js";
import { initWorkspace, render } from "./components/workspace.js";

initCore();
initWorkspace();
render();
