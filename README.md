# usage-limits

A Claude Code mod that shows your plan usage limits while you work:

- **A thin line above the message box** with the 5-hour and weekly limits, coloured green, amber (70%+) or red (90%+), and when each one resets.
- **A "Usage limits" side pane** with larger bars and reset times. Open it with `/usage-limits` (it does not open on its own).

The figures update after every reply and refresh every minute. It works in the terminal and in the Claude desktop app's Code tab. On an API key, Bedrock or Vertex there are no plan limits, so nothing is shown.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install usage-limits --marketplace code-steadfast/claude-usage-limits
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it load in every session).

From a shell:

```bash
claude plugin install usage-limits --marketplace code-steadfast/claude-usage-limits
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `code-steadfast/claude-usage-limits`, then **Add plugin**.

This repository is private: installing needs read access to it on GitHub and a git credential for github.com on your machine (an SSH key, or `gh auth login` then `gh auth setup-git`).
