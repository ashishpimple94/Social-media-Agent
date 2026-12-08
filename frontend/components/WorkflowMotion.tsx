export function WorkflowMotion() {
  return (
    <svg className="workflow-motion" viewBox="0 0 560 280" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor">
        <path opacity=".16" d="M20 248C152 248 184 132 330 132S475 34 570 34M68 282C208 282 237 176 363 176S501 86 570 86M116 302C254 302 284 217 396 217S524 137 570 137" />
        <path className="workflow-motion-trace" pathLength="100" d="M20 248C152 248 184 132 330 132S475 34 570 34" />
        <circle className="workflow-motion-ring" cx="330" cy="132" r="22" />
        <circle className="workflow-motion-particle" cx="363" cy="176" r="7" opacity=".42" />
        <circle className="workflow-motion-particle" cx="464" cy="88" r="5" opacity=".55" />
        <path opacity=".45" d="M472 164v24m-12-12h24M253 79v16m-8-8h16" />
      </g>
      <circle cx="330" cy="132" r="5" fill="currentColor" />
    </svg>
  );
}
