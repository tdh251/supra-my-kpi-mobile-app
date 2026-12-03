import { DataChange } from "../../src/motion/DataChange";
import {
  AnimatedSuccessCheck,
  successHaptic,
  MotionButton as Button,
  MotionIconButton as IconButton,
} from "../../src/motion/components";

import React, { useEffect, useState } from "react";
import { RefreshControl, View } from "react-native";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Chip,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import {
  CalendarCheck,
  RefreshCw,
  LogIn,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";
import {
  Header,
  Page,
  Panel,
  Section,
  styles,
  useNotify,
} from "../../src/components/common";
import { AttendanceEditor } from "../../src/components/AttendanceEditor";
import { useAttendanceStore } from "../../src/stores/attendanceStore";
import { useSettingsStore } from "../../src/stores/settingsStore";
import { Attendance } from "../../src/types";
import {
  clock,
  dateKey,
  displayDate,
  number,
  shiftMonth,
} from "../../src/utils/format";
import { workingHours } from "../../src/utils/attendance";
import { parseDecimal, validBreak } from "../../src/utils/validation";
export default function AttendanceScreen() {
  const t = useTheme();
  const a = useAttendanceStore();
  const { settings, token } = useSettingsStore();
  const notify = useNotify();
  const [receipt, setReceipt] = useState(0);
  const [editor, setEditor] = useState<Attendance | null>(null);
  const [breakDraft, setBreakDraft] = useState<string | null>(null);
  const [monthDraft, setMonthDraft] = useState<string | null>(null);
  const connected = !!settings.apiUrl && !!token;
  const current = a.active ?? a.today;
  const breakMinutes = parseDecimal(
    breakDraft ?? String(current?.breakMinutes ?? settings.breakMinutes),
  );
  const actual = current
    ? workingHours(current.checkIn, current.checkOut, current.breakMinutes)
    : null;
  const doWrite = async (action: "checkIn" | "checkOut") => {
    if (!validBreak(breakMinutes)) {
      notify("Thời gian nghỉ phải là số nguyên từ 0 đến 1.440 phút.");
      return;
    }
    try {
      await a.write(action, {
        date: action === "checkOut" ? (current?.date ?? dateKey()) : dateKey(),
        breakMinutes,
      });
      setBreakDraft(null);
      successHaptic();
      setReceipt((n) => n + 1);
      notify(
        action === "checkIn"
          ? "Đã check-in trên Google Sheets."
          : "Đã check-out trên Google Sheets.",
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : "Chấm công thất bại.");
    }
  };
  const changeMonth = (value: string) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
      notify("Nhập tháng theo yyyy-MM.");
      return;
    }
    setMonthDraft(null);
    void a.refresh(value);
  };
  const completed = a.history.filter(
    (r) => workingHours(r.checkIn, r.checkOut, r.breakMinutes) !== null,
  );
  const emptyRecord: Attendance = {
    date: dateKey(),
    checkIn: null,
    checkOut: null,
    breakMinutes: settings.breakMinutes,
    workingHours: null,
    status: "Đi làm",
    updatedAt: "",
  };
  return (
    <Page
      refreshControl={
        <RefreshControl
          refreshing={a.busy}
          onRefresh={() => {
            if (connected) void a.refresh();
          }}
          tintColor={t.colors.primary}
        />
      }
    >
      <Header
        title="Chấm công"
        subtitle={<LiveClock />}
        icon={CalendarCheck}
        action={
          <IconButton
            accessibilityLabel="Tải lại chấm công"
            disabled={a.busy || !connected}
            icon={(p) => <RefreshCw {...p} />}
            onPress={() => void a.refresh()}
          />
        }
      />
      <Panel>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text variant="titleMedium">Google Sheets</Text>
            <Text style={{ fontSize: 12, color: t.colors.onSurfaceVariant }}>
              {a.verified
                ? "Đã tải dữ liệu từ máy chủ"
                : connected
                  ? "Chưa xác minh kết nối"
                  : "Đồng bộ chấm công"}
            </Text>
          </View>
          <Chip compact>{a.verified ? "Đã kết nối" : "Chưa kết nối"}</Chip>
        </View>
        {!connected && (
          <>
            <Text>
              Cấu hình Apps Script URL và API Token để tải ngày công. KPI vẫn sử
              dụng được khi offline.
            </Text>
            <Button mode="contained" onPress={() => router.push("/settings")}>
              Mở cài đặt kết nối
            </Button>
          </>
        )}
      </Panel>
      {!!a.error && (
        <Panel style={{ borderColor: t.colors.error }}>
          <Text style={{ color: t.colors.error }} accessibilityRole="alert">
            {a.error}
          </Text>
          <Button
            mode="outlined"
            disabled={a.busy || !connected}
            onPress={() => void a.refresh()}
          >
            Thử tải lại
          </Button>
        </Panel>
      )}
      {a.busy && (
        <ActivityIndicator accessibilityLabel="Đang đồng bộ chấm công" />
      )}
      <Panel
        style={{
          backgroundColor: "#182F68",
          borderColor: "#182F68",
          alignItems: "center",
          paddingVertical: 24,
        }}
      >
        <View style={{ position: "absolute", right: 16, top: 16 }}>
          <AnimatedSuccessCheck
            reached={receipt > 0}
            pulseKey={receipt}
            color="#86EFAC"
          />
        </View>
        <Text style={{ color: "#C7D9FF", fontSize: 12 }}>
          GIỜ LÀM VIỆC THỰC TẾ
        </Text>
        <DataChange revision={current?.updatedAt ?? ""}>
          <Text style={{ color: "white", fontSize: 38, fontWeight: "800" }}>
            {actual === null ? "—" : `${number(actual, 2)} giờ`}
          </Text>
          <Text style={{ color: "#C7D9FF", fontSize: 12 }}>
            {current
              ? `${clock(current.checkIn)} – ${clock(current.checkOut)} · nghỉ ${current.breakMinutes} phút`
              : "Chưa có dữ liệu chấm công"}
          </Text>
          {current && (
            <Text style={{ color: "#C7D9FF", fontSize: 12 }}>
              Tổng ca:{" "}
              {current.checkIn && current.checkOut
                ? `${number((Date.parse(current.checkOut) - Date.parse(current.checkIn)) / 3600000, 2)} giờ`
                : "—"}{" "}
              · Ngày công {displayDate(current.date)}
            </Text>
          )}
          <Text style={{ color: "#8FF0C0", fontSize: 12 }}>
            {actual !== null
              ? "Hoàn thành"
              : current?.checkIn
                ? "Đang trong ca"
                : a.loaded
                  ? "Chưa check-in"
                  : "Chưa tải dữ liệu"}
          </Text>
          {a.error && current && (
            <Text style={{ color: "#FFD7A8", fontSize: 11 }}>
              Dữ liệu hiển thị chưa được xác minh lại
            </Text>
          )}
        </DataChange>
      </Panel>
      <View style={[styles.row, { alignItems: "stretch" }]}>
        {[
          { label: "Check-in", stamp: current?.checkIn ?? null, Icon: LogIn },
          {
            label: "Check-out",
            stamp: current?.checkOut ?? null,
            Icon: LogOut,
          },
        ].map(({ label, stamp, Icon }) => (
          <Panel key={label} style={{ flex: 1, padding: 14 }}>
            <Icon color={t.colors.primary} size={23} />
            <Text style={{ color: t.colors.onSurfaceVariant }}>{label}</Text>
            <Text variant="headlineMedium" style={{ fontWeight: "700" }}>
              {clock(stamp)}
            </Text>
            {stamp && (
              <Text style={{ fontSize: 11 }}>
                {displayDate(dateKey(new Date(stamp)))}
              </Text>
            )}
          </Panel>
        ))}
      </View>
      <TextInput
        mode="outlined"
        label="Thời gian nghỉ hôm nay (phút)"
        value={
          breakDraft ?? String(current?.breakMinutes ?? settings.breakMinutes)
        }
        onChangeText={setBreakDraft}
        keyboardType="number-pad"
        disabled={a.busy}
      />
      <Button
        mode="contained"
        icon={(p) => <LogIn {...p} />}
        disabled={!connected || a.busy || !a.verified || !!current?.checkIn}
        onPress={() => void doWrite("checkIn")}
      >
        Check-in
      </Button>
      <Button
        mode="contained-tonal"
        icon={(p) => <LogOut {...p} />}
        disabled={
          !connected ||
          a.busy ||
          !a.verified ||
          !current?.checkIn ||
          !!current?.checkOut
        }
        onPress={() => void doWrite("checkOut")}
      >
        Check-out
      </Button>
      <Button
        mode="outlined"
        disabled={!connected || a.busy || !a.verified}
        onPress={() => setEditor(current ?? emptyRecord)}
      >
        Chỉnh sửa giờ và thời gian nghỉ
      </Button>
      <Text style={{ color: t.colors.onSurfaceVariant, fontSize: 11 }}>
        Chấm công dùng thời gian máy chủ, làm tròn xuống 30 phút. Đổi thời gian
        nghỉ sau khi đã chấm công bằng nút Chỉnh sửa.
      </Text>
      <Section title="Lịch sử chấm công" />
      <Panel>
        <View style={styles.row}>
          <IconButton
            accessibilityLabel="Tháng trước"
            disabled={!connected || a.busy}
            icon={(p) => <ChevronLeft {...p} />}
            onPress={() => changeMonth(shiftMonth(a.month, -1))}
          />
          <TextInput
            accessibilityLabel="Tháng chấm công yyyy-MM"
            value={monthDraft ?? a.month}
            onChangeText={setMonthDraft}
            onSubmitEditing={() => changeMonth(monthDraft ?? a.month)}
            style={{ flex: 1, backgroundColor: t.colors.surface }}
            dense
          />
          <IconButton
            accessibilityLabel="Tháng sau"
            disabled={!connected || a.busy}
            icon={(p) => <ChevronRight {...p} />}
            onPress={() => changeMonth(shiftMonth(a.month, 1))}
          />
        </View>
        {monthDraft !== null && (
          <Button
            disabled={a.busy || !connected}
            onPress={() => changeMonth(monthDraft)}
          >
            Xem tháng
          </Button>
        )}
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Text>Ngày công: {completed.length}</Text>
          <Text style={{ fontWeight: "700" }}>
            Tổng{" "}
            {number(
              completed.reduce(
                (sum, r) =>
                  sum +
                  (workingHours(r.checkIn, r.checkOut, r.breakMinutes) ?? 0),
                0,
              ),
              2,
            )}{" "}
            giờ
          </Text>
        </View>
        {!a.history.length && (
          <Text style={{ color: t.colors.onSurfaceVariant }}>
            {a.loaded
              ? "Tháng này chưa có ngày công."
              : "Kết nối và tải dữ liệu để xem lịch sử."}
          </Text>
        )}
        {a.history.map((r) => (
          <View
            key={r.date}
            style={[
              styles.row,
              {
                borderTopWidth: 1,
                borderTopColor: t.colors.outline,
                paddingTop: 10,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "700" }}>{displayDate(r.date)}</Text>
              <Text style={{ fontSize: 12 }}>
                {clock(r.checkIn)} – {clock(r.checkOut)} · nghỉ {r.breakMinutes}{" "}
                phút
              </Text>
              <Text style={{ fontSize: 11, color: t.colors.onSurfaceVariant }}>
                {r.status} ·{" "}
                {workingHours(r.checkIn, r.checkOut, r.breakMinutes) === null
                  ? "Chưa đủ giờ"
                  : `${number(workingHours(r.checkIn, r.checkOut, r.breakMinutes)!, 2)} giờ`}
              </Text>
            </View>
            <Button
              compact
              disabled={a.busy || !a.verified}
              onPress={() => setEditor(r)}
            >
              Sửa
            </Button>
          </View>
        ))}
      </Panel>
      {editor && (
        <AttendanceEditor
          record={editor}
          breakDefault={settings.breakMinutes}
          onClose={() => setEditor(null)}
        />
      )}
    </Page>
  );
}

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <Text style={{ fontSize: 12, fontVariant: ["tabular-nums"] }}>
      {displayDate(dateKey(now))} · {clock(now, true)}
    </Text>
  );
}
