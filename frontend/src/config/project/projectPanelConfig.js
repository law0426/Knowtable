
export const projectPanelConfig = {
    dimensions: {
        width: 320,
        maxHeight: 600,
        actionsReservedHeight: 64,
    },

    positioning: {
        topOffset: 16,
        leftOffset: 8,
    },

    surface: {
        // Slightly brighten the workspace beneath the panel.
        backgroundColor: "#33363E",
        backgroundOpacity: 0.75,
        borderRadius: 10,

        // Constant, non-local shadow.
        shadow: "0 8px 26px rgba(0, 0, 0, 0.74)",
    },

    spacing: {
        panelPadding: 12,
        actionGap: 8,
        sectionGap: 16,
    },

    border: {
        activationDistance: 155,
        illuminationRadius: 145,
        illuminationIntensity: 0.99,
        minimumOpacity: 0.04,
        thickness: 1.0,
        color: "rgba(255, 255, 255, 0.95)",
    },

    actions: {
        columns: 3,
        buttonPadding: "10px 6px",
        minHeight: 72,
        shadowClearance: 8,

        backgroundColor: "#3A3E47",
        backgroundOpacity: 0.75,
        hoverBackground: "#424751",
        hoverBackgroundOpacity: 0.97,
        textColor: "rgba(255, 255, 255, 0.92)",
        iconColor: "rgba(255, 255, 255, 0.95)",

        borderRadius: 8,
        labelFontSize: 12,
        iconSize: 19,

        // Constant button shadow.
        shadow: "0 2px 8px rgba(0, 0, 0, 0.55)",
        pressedShadow: "0 1px 3px rgba(0, 0, 0, 0.55)",

        // Independently adjustable local border.
        border: {
            activationDistance: 125,
            illuminationRadius: 115,
            illuminationIntensity: 0.99,
            minimumOpacity: 0.03,
            thickness: 1.0,
            color: "rgba(255, 255, 255, 0.95)",
        },
    },

    animation: {
        duration: 180,
    },
};
