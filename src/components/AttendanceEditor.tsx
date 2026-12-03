import { useClosingTransition } from "../motion/settings";
import { MotionButton as Button } from "../motion/components";
import React, { useState } from "react";
import { Text, TextInput, useTheme } from "react-native-paper";
import { Attendance } from "../types";
import { clock, dateKey, displayDate } from "../utils/format";
import { localTimestamp, workingHours } from "../utils/attendance";
import { parseDecimal, validBreak } from "../utils/validation";
import { useAttendanceStore } from "../stores/attendanceStore";
import { Confirm, Sheet, useNotify } from "./common";
export function AttendanceEditor({
  record,
  breakDefault,
  onClose: onClosed,
}: {
  record: Attendance;
  breakDefault: number;
  onClose: () => void;
}) {
  const { closing, close: onClose } = useClosingTransition(onClosed);
  const [checkIn, setCheckIn] = useState(
    record.checkIn ? clock(record.checkIn) : "",
  );
  const [checkOut, setCheckOut] = useState(
    record.checkOut ? clock(record.checkOut) : "",
  );
  const [outDate, setOutDate] = useState(
    record.checkOut ? dateKey(new Date(record.checkOut)) : record.date,
  );
  const [rest, setRest] = useState(String(record.breakMinutes ?? breakDefault));
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const { write, busy } = useAttendanceStore();
  const notify = useNotify();
  const t = useTheme();
  const input = localTimestamp(record.date, checkIn);
  const output = checkOut ? localTimestamp(outDate, checkOut) : null;
  const minutes = parseDecimal(rest);
  const net = workingHours(input, output, minutes);
  const prepare = () => {
    if (
      !input ||
      (checkOut && (!output || net === null)) ||
      !validBreak(minutes)
    ) {
      setError(
        "Kiểm tra ngày yyyy-MM-dd, giờ HH:mm, ca tối đa 24 giờ và thời gian nghỉ. Check-out phải sau check-in và còn giờ làm sau nghỉ.",
      );
      return;
    }
    setError("");
    setConfirming(true);
  };
  const save = async () => {
    setConfirming(false);
    try {
      await write("updateAttendance", {
        date: record.date,
        checkIn: input,
        checkOut: output,
        breakMinutes: minutes,
        expectedUpdatedAt: record.updatedAt,
      });
      notify("Đã lưu chấm công trên Google Sheets.");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lưu thất bại.");
    }
  };
  return (
    <>
      <Sheet
        visible={!closing && !confirming}
        title={`Sửa ngày ${displayDate(record.date)}`}
        onClose={onClose}
      >
        <Text>
          Giờ sẽ làm tròn xuống theo 30 phút. Với ca qua đêm, nhập rõ ngày
          check-out.
        </Text>
        <TextInput
          mode="outlined"
          label="Check-in (HH:mm)"
          value={checkIn}
          onChangeText={setCheckIn}
          placeholder="07:00"
          keyboardType="numbers-and-punctuation"
        />
        <TextInput
          mode="outlined"
          label="Ngày check-out (yyyy-MM-dd)"
          value={outDate}
          onChangeText={setOutDate}
          placeholder="2026-12-03"
        />
        <TextInput
          mode="outlined"
          label="Check-out (HH:mm, có thể trống)"
          value={checkOut}
          onChangeText={setCheckOut}
          placeholder="16:30"
          keyboardType="numbers-and-punctuation"
        />
        <TextInput
          mode="outlined"
          label="Thời gian nghỉ (phút)"
          value={rest}
          onChangeText={setRest}
          keyboardType="number-pad"
        />
        {!!error && (
          <Text style={{ color: t.colors.error }} accessibilityRole="alert">
            {error}
          </Text>
        )}
        <Button
          mode="contained"
          loading={busy}
          disabled={busy}
          onPress={prepare}
        >
          Xem giờ sẽ lưu
        </Button>
      </Sheet>
      <Confirm
        visible={confirming}
        title="Xác nhận giờ chấm công"
        message={`${displayDate(record.date)} ${clock(input)} → ${output ? `${displayDate(outDate)} ${clock(output)}` : "Chưa check-out"}\nNghỉ ${minutes} phút · ${net === null ? "Chưa đủ giờ" : `${net.toLocaleString("vi-VN")} giờ thực tế`}`}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void save()}
      />
    </>
  );
}
