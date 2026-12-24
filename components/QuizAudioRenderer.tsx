"use client";

import { useEffect, useState } from "react";
import {
  AudioTrack,
  useLocalParticipant,
  useRoomContext,
  useTracks,
} from "@livekit/components-react";
import { RoomEvent, Track } from "livekit-client";

export function QuizAudioRenderer() {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const [, setTick] = useState(0);

  useEffect(() => {
    const onAttrChange = () => setTick((t) => t + 1);
    room.on(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    return () => {
      room.off(RoomEvent.ParticipantAttributesChanged, onAttrChange);
    };
  }, [room]);

  const audioTracks = useTracks([
    Track.Source.Microphone,
    Track.Source.ScreenShareAudio,
  ]);

  const myRole = localParticipant.attributes?.role;
  const myTeam = localParticipant.attributes?.team || "Unassigned";

  return (
    <>
      {audioTracks
        .filter((t) => !t.participant.isLocal)
        .map((trackRef) => {
          const speakerRole = trackRef.participant.attributes?.role;
          const speakerTeam =
            trackRef.participant.attributes?.team || "Unassigned";
          const speakerMode =
            trackRef.participant.attributes?.talkMode || "team";

          const isSameAssignedTeam =
            myRole !== "host" &&
            speakerRole !== "host" &&
            myTeam !== "Unassigned" &&
            speakerTeam === myTeam;

          const canHear =
            speakerRole === "host" ||
            speakerMode === "all" ||
            isSameAssignedTeam ||
            trackRef.source === Track.Source.ScreenShareAudio;

          return (
            <AudioTrack
              key={`${trackRef.participant.identity}-${trackRef.source}`}
              trackRef={trackRef}
              muted={!canHear}
            />
          );
        })}
    </>
  );
}
