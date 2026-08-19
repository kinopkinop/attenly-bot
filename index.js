(async () => {

    // =========================
  
    // 設定
  
    // =========================
    // 表示している勤怠表の年。
  
    // 別の年を表示する場合だけ変更する。
  
    const YEAR = new Date().getFullYear();
    const START_TIME = "09:30";
  
    const END_TIME = "18:00";
    const REST_START = "12:00";
  
    const REST_END = "13:00";
    // false: 今日を除外して昨日まで入力
  
    // true : 今日も入力対象にする
  
    const INCLUDE_TODAY = false;
    // 実行前に対象日を確認するダイアログを出す
  
    const SHOW_CONFIRM = true;
    const sleep = ms =>
  
      new Promise(resolve => setTimeout(resolve, ms));
    // =========================
  
    // 日付関連
  
    // =========================
    const formatDate = timestamp => {
  
      const date = new Date(timestamp);
      return [
  
        date.getFullYear(),
  
        String(date.getMonth() + 1).padStart(2, "0"),
  
        String(date.getDate()).padStart(2, "0")
  
      ].join("/");
  
    };
    const formatHolidayKey = date => {
  
      return [
  
        date.getFullYear(),
  
        String(date.getMonth() + 1).padStart(2, "0"),
  
        String(date.getDate()).padStart(2, "0")
  
      ].join("-");
  
    };
    // =========================
  
    // 祝日データ取得
  
    // =========================
    const getHolidays = async () => {
  
      const response = await fetch(
  
        "https://holidays-jp.github.io/api/v1/date.json",
  
        {
  
          cache: "no-store"
  
        }
  
      );
      if (!response.ok) {
  
        throw new Error(
  
          `祝日データの取得に失敗しました: ${response.status}`
  
        );
  
      }
      return response.json();
  
    };
    // =========================
  
    // Reactの保存処理を取得
  
    // =========================
    const getModalTarget = () => {
  
      const saveButton = [...document.querySelectorAll("button")]
  
        .find(button =>
  
          button.innerText.trim().includes("保存")
  
        );
      if (!saveButton) {
  
        return null;
  
      }
      const fiberKey = Object.keys(saveButton)
  
        .find(key =>
  
          key.includes("react") ||
  
          key.includes("Fiber")
  
        );
      if (!fiberKey) {
  
        return null;
  
      }
      let fiber = saveButton[fiberKey];
      while (fiber) {
  
        const props =
  
          fiber.stateNode?.props ??
  
          fiber.memoizedProps ??
  
          fiber.pendingProps;
        if (
  
          props?.actions?.edit &&
  
          props?.preExecDelegate &&
  
          props?.values?.date
  
        ) {
  
          return props;
  
        }
        fiber = fiber.return;
  
      }
      return null;
  
    };
    const waitForTargetDate = async (
  
      expectedDate,
  
      timeout = 5000
  
    ) => {
  
      const startedAt = Date.now();
      while (Date.now() - startedAt < timeout) {
  
        const target = getModalTarget();
        if (target) {
  
          const currentDate =
  
            formatDate(target.values.date);
          if (currentDate === expectedDate) {
  
            return target;
  
          }
  
        }
        await sleep(100);
  
      }
      throw new Error(
  
        `${expectedDate} のモーダル確認に失敗しました`
  
      );
  
    };
    // =========================
  
    // 日付行取得
  
    // =========================
    const getDateRows = () => {
  
      return [...document.querySelectorAll("tr.jss276")]
  
        .slice(1)
  
        .map(row => {
  
          const dateText =
  
            row.cells?.[0]?.innerText.trim() ?? "";
          const startText =
  
            row.cells?.[1]?.innerText.trim() ?? "";
          const endText =
  
            row.cells?.[2]?.innerText.trim() ?? "";
          const match = dateText.match(
  
            /^(\d{2})\/(\d{2})\(([日月火水木金土])\)$/
  
          );
          if (!match) {
  
            return null;
  
          }
          const [, month, day, week] = match;
          const date = new Date(
  
            YEAR,
  
            Number(month) - 1,
  
            Number(day),
  
            12,
  
            0,
  
            0
  
          );
          return {
  
            dateText,
  
            date,
  
            week,
  
            startText,
  
            endText,
  
            expectedDate: [
  
              YEAR,
  
              month,
  
              day
  
            ].join("/"),
  
            holidayKey: formatHolidayKey(date),
  
            hasInput: Boolean(startText || endText)
  
          };
  
        })
  
        .filter(Boolean);
  
    };
    const findRowByDateText = dateText => {
  
      return [...document.querySelectorAll("tr.jss276")]
  
        .find(row =>
  
          row.cells?.[0]?.innerText.trim() === dateText
  
        );
  
    };
    // =========================
  
    // 実行
  
    // =========================
    try {
  
      console.log("祝日データを取得しています...");
      const holidays = await getHolidays();
      const today = new Date();
  
      today.setHours(0, 0, 0, 0);
      const targetDays = getDateRows()
  
        .map(item => {
  
          const comparisonDate = new Date(item.date);
  
          comparisonDate.setHours(0, 0, 0, 0);
          const isWeekend =
  
            item.week === "土" ||
  
            item.week === "日";
          const isHoliday =
  
            Object.prototype.hasOwnProperty.call(
  
              holidays,
  
              item.holidayKey
  
            );
          const isFuture = INCLUDE_TODAY
  
            ? comparisonDate > today
  
            : comparisonDate >= today;
          return {
  
            ...item,
  
            isWeekend,
  
            isHoliday,
  
            holidayName:
  
              holidays[item.holidayKey] ?? "",
  
            isFuture
  
          };
  
        })
  
        .filter(item =>
  
          !item.isWeekend &&
  
          !item.isHoliday &&
  
          !item.isFuture &&
  
          !item.hasInput
  
        );
      console.table(
  
        targetDays.map(item => ({
  
          日付: item.dateText,
  
          出社: START_TIME,
  
          退社: END_TIME,
  
          祝日: item.holidayName || "対象外"
  
        }))
  
      );
      console.log(
  
        "実行対象:",
  
        targetDays.map(item => item.dateText)
  
      );
      console.log("対象件数:", targetDays.length);
      if (targetDays.length === 0) {
  
        console.log("入力対象の日付はありません");
  
        return;
  
      }
      if (SHOW_CONFIRM) {
  
        const accepted = confirm(
  
          [
  
            "以下の日付に勤怠を入力します。",
  
            "",
  
            ...targetDays.map(item => item.dateText),
  
            "",
  
            `出社：${START_TIME}`,
  
            `退社：${END_TIME}`,
  
            `休憩：${REST_START}〜${REST_END}`,
  
            "",
  
            "実行しますか？"
  
          ].join("\n")
  
        );
        if (!accepted) {
  
          console.log("処理をキャンセルしました");
  
          return;
  
        }
  
      }
      const results = [];
      for (const item of targetDays) {
  
        console.log(`開始: ${item.dateText}`);
        try {
  
          // Reactによる再描画に備えて、毎回行を取り直す
  
          const row = findRowByDateText(item.dateText);
          if (!row) {
  
            throw new Error("日付行が見つかりません");
  
          }
          row.click();
          const target = await waitForTargetDate(
  
            item.expectedDate
  
          );
          const body = target.preExecDelegate({
  
            ...target.attrs,
  
            ...target.values,
            start_time: START_TIME,
  
            end_time: END_TIME,
            rest_times: {
  
              fixed_rest: [
  
                {
  
                  start: REST_START,
  
                  end: REST_END
  
                }
  
              ],
  
              overtime_rests: [],
  
              irregular_rests: null
  
            },
            overtime_hours: null,
  
            working_hours: null,
  
            rest_hours: null
  
          });
          console.log(`保存中: ${item.dateText}`, body);
          await target.actions.edit(body);
          console.log(`保存成功: ${item.dateText}`);
          results.push({
  
            date: item.dateText,
  
            result: "成功"
  
          });
          await sleep(300);
          const closeButton =
  
            document.querySelector("button.jss190");
          if (!closeButton) {
  
            throw new Error(
  
              "閉じるボタンが見つかりません"
  
            );
  
          }
          closeButton.click();
          // 閉じるボタンはDOMに残るため、
  
          // 消えるのを待たず固定時間だけ待つ
  
          await sleep(700);
        } catch (error) {
  
          console.error(
  
            `処理失敗: ${item.dateText}`,
  
            error
  
          );
          results.push({
  
            date: item.dateText,
  
            result: `失敗: ${error.message}`
  
          });
          break;
  
        }
  
      }
      console.table(results);
      const successCount = results
  
        .filter(item => item.result === "成功")
  
        .length;
      console.log(
  
        `自動入力終了: ${successCount}/${targetDays.length}件成功`
  
      );
    } catch (error) {
      console.error("自動入力を中止しました", error);
    }
  })();
  