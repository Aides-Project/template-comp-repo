# Independent service reads

[简体中文](#多来源读取) · [Offline checks / 离线检查](#offline-checks)

Use this example in a disposable workspace. Its two pages share no
account, data, navigation or permission. Each button initiates one
read. Opening either page and switching the UI language send nothing.
The example has no service approval. Never publish it or use a personal
account to test it.

| Page | User action | What to check |
| --- | --- | --- |
| [Find Wikipedia articles](component/views/articles.json) | Choose English or Chinese and search for a public term such as “Orbit”. | With the Wikipedia read enabled, only the edition and query go to the host. No account or resource is requested. Show the status, retrieval time, titles and source links. Check the article and license before reuse. |
| [Asana project sections](component/views/sections.json) | Provide a synthetic authorized project such as `asana.12001.12002` and choose **List sections**. | The host needs a reviewed Asana OAuth connection and project grant in this Area. Check the workspace and project IDs. Display only section titles. A partial page or a failed request cannot prove that a section was deleted. |

For a reviewed implementation, use **Settings → Accounts** to connect
Asana, then grant one selected project and the `sections` operation.
The host validates subject, workspace, project membership and scopes.
Typing a resource ID grants nothing. Stop on missing review or consent.
Do not paste credentials or substitute a generic OAuth, HTTP or Agent
route. To disconnect, remove the project's grant in the Area, then use
Accounts to disconnect the source. Verify provider revocation separately.
With Asana unavailable, Wikipedia should remain independently usable.

## 多来源读取

本示例用于隔离工作区，尚未获准接入真实服务。请勿发布示例或使用个人
账号测试。两个页面各自绑定一个来源。仅主动点击按钮才发起读取，打开
页面、切换界面语言均不发请求。两个页面不共享账号、操作权限或结果。

- 在[查找维基百科条目](component/views/articles.json)选择英文或中文，
  用“轨道”等公开关键词搜索。单独启用维基百科读取权限。只向宿主提交
  语言和关键词，无需账号或项目。查看状态、获取时间、标题及出处。
  复用内容前核对原文和许可。
- 在 [Asana 项目分区](component/views/sections.json)输入已授权的合成项目，
  例如 `asana.12001.12002`，点击“查看分区”。原生结果仅展示分区名称。
  部分结果或读取失败不能证明某个分区已删除。

仅在获得相应审核的实现中，通过“设置 → 账号”连接 Asana，再在当前领域
授予选定项目及 `sections` 读取权限。宿主核验主体、工作区、项目归属与
授权范围。填写编号不会获得权限。缺少审核或用户许可时停止，不粘贴
凭据，不切换到通用 OAuth、HTTP 或代理路径。撤权时先在领域移除项目
授权，再在账号设置中断开来源。单独核实供应商侧是否已撤销。Asana
未连接或失效时，仍应能独立使用已启用的维基百科。

## Offline checks

From the template root, use Node.js 24.12 or later. Set
`AIDES_COMPONENT_CLI` to the absolute `cli/index.mts` path in the
[pinned checkout](../../README.md#development) containing `schemas/v1/service-groups.json` and
`sdk/testing/service-groups.mts`. For installation only, set
`AIDES_DEBUG_SERVER` to a matching absolute debug executable with its
runner. Leave it unset to test just the tools. Older tools may accept
the files while reporting only `service: 1`. The guard below stops in
that case.

在模板根目录使用 Node.js 24.12 或更新版本。将 `AIDES_COMPONENT_CLI`
设为[工作流锁定版本](../../README.md#development)中 `cli/index.mts` 的绝对路径，确认含上述 Schema
和 SDK。安装回放另将 `AIDES_DEBUG_SERVER` 设为带配套运行器的调试
宿主绝对路径，未设置时仅测试工具。旧版工具可能仅返回 `service: 1`，
下面的检查会停止后续步骤。

~~~sh
(
  set -eu
  demo=examples/groups/component
  tools="$(dirname "$AIDES_COMPONENT_CLI")"
  test -f "$tools/../schemas/v1/service-groups.json"
  test -f "$tools/../sdk/testing/service-groups.mts"
  node "$AIDES_COMPONENT_CLI" inspect "$demo" --json | node -e '
    const info = JSON.parse(require("node:fs").readFileSync(0, "utf8"))
    require("node:assert/strict").deepEqual(info.hostRequirements,
      {service:1, ecosystemServices:2, serviceGroups:1})'
  node --test test/groups.test.mjs
  node "$AIDES_COMPONENT_CLI" validate "$demo"
  node "$AIDES_COMPONENT_CLI" locales "$demo"
  node "$AIDES_COMPONENT_CLI" test "$demo" examples/groups/contracts.json
  node "$AIDES_COMPONENT_CLI" package "$demo" dist/groups
  zip=dist/groups/sources-example-1.0.0.zip
  node "$AIDES_COMPONENT_CLI" verify "$zip" "$zip.sha256"
  node "$AIDES_COMPONENT_CLI" inspect "$zip"
)
~~~

Expect 27 [contract cases](contracts.json), five tests without skips,
and complete English and Simplified Chinese messages. The tests create
an unprivileged CLI starter, substitute the sample under a new ID and
verify two byte-identical ZIPs. The optional host check installs, joins
and leaves an Area, then uninstalls. It never invokes an outbound action.
The fixtures cover shape and caller restrictions. Live consent, revocation
during a read, paired clients and provider access need separate tests.

预期 27 条[契约用例](contracts.json)、五项测试全部通过且无跳过，英语和
简中均无缺键。测试先创建无额外权限的项目，再沿用新 ID 换入示例，
验证两次构建的 ZIP 逐字节一致。选配的宿主测试仅安装、加入和离开
领域、卸载，禁止外发。夹具检查参数、返回结构及调用者限制。
实际同意、读取中途撤权、配对端及服务准入需要分别验证。

## Adapt safely / 安全改造

1. Follow the [creator checklist](../../CONTRIBUTING.md#creator-checklist).
   Keep your own ID. Replace the starter and tests, copy only required
   runtime files and put fixtures under `test/fixtures/`. Keep one
   connector and one View dependency per source. Use
   `ServiceGroupConnector` from `sdk/typescript/index.d.ts` and
   `serviceGroupConnectorIssue(connector, entryID)` from `sdk/testing/index.mts`.
   An undefined issue means the structural check passed. Require a separate
   host review of each route and caller.
2. Require stable Aides 0.8.3 or later on both peers. Both markers above
   are derived for the installation. Only `service` executes here. Preserve
   existing installations and user-disabled choices on upgrade. Move all
   four workflow references together only after the reviewed commit is
   public and the same tests pass against it.
3. Test with each source disabled in turn, then revoke one while a
   response is pending. Discard the stale response. Keep the other source
   usable. Treat returned strings as data. Neither read allows model input,
   storage, indexing, embeddings, automation, export or forwarding.

1. 按[创建清单](../../CONTRIBUTING.md#creator-checklist)保留自己的 ID，
   替换初始内容与测试，仅复制需要的运行文件。夹具放入 `test/fixtures/`。
   每个来源独立声明连接器及页面依赖。沿用上述 SDK 类型与校验函数。
   返回 `undefined` 表示结构通过，宿主还要独立审核路由和调用者。
2. 两端最低要求稳定版 Aides 0.8.3。宿主按安装包推导上述协商标记。
   仅 `service` 负责执行。升级时保留可用旧版及用户关闭的选项。
   待复核提交公开可用并通过同版测试后，统一更新四处工作流引用。
3. 逐个停用来源，再在响应返回前撤销权限。丢弃迟到结果，确保另一
   来源仍然可用。外部字符串按数据处理。两项读取均未授权模型输入、
   存储、索引、向量化、自动化、导出或转发。
