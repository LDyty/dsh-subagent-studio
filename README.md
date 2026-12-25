# dsh-subagent-studio

面向 DeepSeek Harness 的用户子代理团队工作室：在会话的右侧「会话面板」里直接添加、嵌套、打开和移出子代理成员，为每个成员选择任意 Agent 预设，也可以先把成员保存为“待启动”稍后再填任务。子代理的运行时仍然使用官方 subagent，本插件只提供用户侧团队入口，并阻止模型自行创建子代理。

> 已验证环境：DSH 0.3.0-rc.5（Windows x64）。
>
> 本插件需要带 `startUserActivation` 宿主入口的 DSH fork。官方上游尚未包含该入口；本工作区的 `deepseek-harness` 分支 `upgrade/dsh-0.3.0-rc.5` 已包含。

## 功能

- **手动添加成员**：选择父成员（团队根或任意可继续成员）、成员预设、名称和初始任务，点击“添加成员”后立即创建一个真实的子代理会话。父成员可以离线，宿主会临时恢复它来挂接新成员，随后释放，不会在父会话里留下额外的恢复记录。
- **待启动成员**：初始任务留空时，先保存为“待启动成员”，不创建子代理会话、不占同时在线名额；之后在列表中点“启动”，填写任务（可在启动前改选预设）再真正创建子代理。待启动成员可以“移除”，不会留下会话或历史。
- **任意层级**：成员可以挂在任意可继续成员下面，层级不受默认委派深度限制；`maxActiveSubagents` 仍限制同一棵团队树中同时在线（含正在启动）的数量，默认 8。待启动成员启动后即可继续作为父成员。
- **每个成员独立预设**：成员创建时可选任意当前可用预设，也可以继承父级当前组合；预设 ID 会记录在子代理会话的 `agentPreset` 投影里，在面板中只读显示。已创建成员中途不能换预设（需要换预设请新建成员）。
- **模型不能自行创建子代理**：插件加载期间，会对所有 Agent 隐藏 `subagent`、`subagent_fork`、`workflow`、`ralph` 以及名称以 `subagent_` 开头的创建工具，并在工具执行处兜底拒绝。`send_message`、`list_agents` 等控制工具不受影响。用户团队入口走宿主 API，不受限制。
- **不自动通知主会话**：成员以 `delivery: 'caller'` 创建，完成时不会把结果作为完成通知注入主会话；结果留在成员自己的会话里。需要查看时点“打开”，需要继续时在子代理会话里发送消息。
- **移出与恢复**：移出成员会将它从团队面板隐藏，并停止它和所有后代当前的工作；不删除会话历史。之后可以在“已移出成员”里恢复显示。隐藏父成员会连带隐藏整个后代子树；父成员仍隐藏时，子成员即使恢复也不会显示。
- **会话面板集成**：注册在 `conversation.session.panel.section`，标题为“子代理团队”，顺序在官方“子代理”活动区之后；当前会话是子代理时显示其所属团队根。
- **状态自动刷新**：面板每 5 秒读取一次团队状态；添加、启动、移除、移出和恢复后立即刷新。

## 安装

1. 保持插件目录与 DSH app、home 同级（测试 profile 使用 `link:../../../dsh-subagent-studio`）。
2. 在 profile 的 `package.json` 中加入 bundles 和 dependencies：

   ```json
   {
     "dsh": {
       "profile": {
         "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-subagent-studio"]
       }
     },
     "dependencies": {
       "dsh-subagent-studio": "link:../../../dsh-subagent-studio"
     }
   }
   ```

3. 在 profile 目录执行 `pnpm install` 并重启 DSH（宿主插件需要重新加载；仅改浏览器端时可热重载）。
4. 打开任意会话的右侧会话面板，找到“子代理团队”区域。

运行时不需要在插件目录执行 `npm install`：`lib/index.js` 和 `lib/client.js` 已内联所有自有代码；客户端只向 shell 模块表请求 React。

## 宿主入口

插件的添加功能调用 `ctx.subagents.startUserActivation(spec)`。这是宿主服务方法，不是模型工具：

```js
await ctx.subagents.startUserActivation({
  root,                    // 团队根 Agent，必须是确切存活的普通会话
  parentSessionId,         // 团队根 id 或该树中的一个可继续成员 id
  provider: 'spawn',
  label: '需求评审',
  name: 'reviewer',        // 可选；省略自动分配 agent-N
  agentPreset: 'reviewer', // 可选；省略继承父级当前组合
  prompt: [{ type: 'text', text: '检查这份需求。' }],
  signal,
  delivery: 'caller',
})
```

宿主会校验根与父成员是否属于同一棵树；父成员离线时只做维护恢复，创建完成后释放，不发布父级的生命周期或完成通知。方法返回 `{ childId, name, messageId, result, dispose }`。调用方必须传入 `delivery: 'caller'` 才能避免主会话收到受管完成通知；本插件固定使用它。

## 数据与行为

- 团队数据存放在 `<DSH_HOME>/subagent-studio/teams.json`：每个团队根记录被移出成员的 Session ID，以及尚未启动的成员配置（id、父成员、预设、名称、标签）。真实成员、预设、状态和层级都从官方子代理目录与 Session 投影实时读取，不另存副本；待启动成员只有配置，没有会话。
- 预设名从请求时的 Agent 预设注册表读取；如果预设已卸载，面板会回退显示预设 ID。
- 成员完成、冷恢复和继续对话都沿用官方 subagent 语义；本插件不修改子代理的工具、模型或上下文继承规则。
- “移出”会调用 `ctx.subagents.interrupt(id, { kind: 'user' })` 停止成员和后代当前的工作；已经在处理中的工具调用是否立刻停止由宿主决定。
- 模型创建禁令会作用于插件所在 profile 中的全部 Agent（包括普通会话和子代理）。若某个工作流工具需要由模型调用，请不要在这个 profile 中安装本插件，或移除本插件的宿主部分。

## 已知限制

- **待启动成员不是真实子会话**：它只是团队面板里的占位配置，启动前不能打开、不能作为父成员，也不占官方子代理容量。启动时宿主才创建真实的子代理 Session；成员的标签和名称沿用待启动时的配置。
- **成员中途换预设未实现**：真实成员创建后预设锁定；需要不同预设请在启动待启动成员前改选，或新建成员。
- **不能删除历史**：移出只记录隐藏并停止运行中的成员，不删除 Session；官方目录和“子代理”区域仍可能显示被隐藏的会话。
- **父级离线恢复有代价**：第一次在离线父成员下添加子成员时，需要短暂恢复父成员。若父成员有未处理输入，创建会失败并提示先继续它，避免维护恢复取消排队输入。
- **模型创建禁令基于已知工具名**：当前覆盖标准 `subagent`、`subagent_fork`，以及所有 `subagent_*` 创建工具、`workflow` 和 `ralph`。通过其他自定义工具名创建子代理的第三方插件不在名单内；可在安装前检查其工具名。
- **运行中的宿主需要重启**：宿主端新增的 `startUserActivation` 和工具禁令不会因为仅修改插件文件而进入已启动的进程；重启后生效。
- **UI 文案为中文**：本插件面向本地中文用户，未接入多语言字典。

## 开发

```powershell
npm run build     # lib/index.js + lib/client.js
npm test          # node:test
npm run check     # 语法检查
```

构建会从 `DSH_HARNESS_ROOT`、同级 `deepseek-harness`、`deepseek-harness-test1` 或 `dsh-workspace/deepseek-harness` 自动查找带 `tsdown` 的 DSH checkout，用它内置的 Rolldown 打包。

## 许可

MITNC-1.0（MIT + NO CLAUDE License，SPDX：`LicenseRef-MITNC-1.0`），见 [LICENSE](LICENSE)。该许可证在 MIT 的基础上排除 Anthropic / Claude 相关方使用。
