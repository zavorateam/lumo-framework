export default {
  apiVersion: 1,
  root: "output",
  props: {
    label: { type: "string", required: false, default: "Badge" },
    value: { type: "number", required: false, default: 0 },
    mode: { type: "string", required: false, default: "idle" }
  },
  events: {
    activate: "string"
  },
  create(context) {
    const root = document.createElement("output");
    root.className = "molt-badge";
    const render = (props) => {
      root.textContent = props.label + ": " + String(props.value ?? 0) + " (" + props.mode + ")";
    };
    render(context.props);
    return {
      root,
      connected() {
        root.addEventListener(
          "click",
          () => context.emit("activate", context.props.label),
          { signal: context.signal }
        );
      },
      update({ props }) {
        render(props);
      },
      destroy() {}
    };
  }
};
