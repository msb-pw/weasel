/** A listener for a press's end, which every pointer's release reaches. */
export const RAW_POINTER_END = [{
  selector: [
    "CallExpression[callee.property.name='addEventListener'][arguments.0.value=/^pointer(up|cancel)$/]",
    "CallExpression[callee.name='addEventListener'][arguments.0.value=/^pointer(up|cancel)$/]",
  ].join(', '),
  message: "End a press with onPointerEnd (@weasel-js/gestures), or follow a drag with openPointerSession (@weasel-js/routing): a bare listener hears every pointer's release, so a second finger ends the first one's press.",
}];
