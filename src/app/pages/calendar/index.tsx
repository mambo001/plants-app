import { Box, Button, Typography } from "@mui/material";
import { useMatch, useSearchParams } from "react-router";

import { countByMonth, describeMonth } from "../../calendar";
import { CropList } from "../../components/crop-list";
import { EmptyList } from "../../components/empty-list";
import { Content, WideHeader } from "../../components/green-header";
import {
  CountAndSort,
  FilterChips,
  SearchField,
} from "../../components/list-controls";
import { MonthChart } from "../../components/month-chart";
import { useCrops } from "../../context";
import { findCrop, MONTHS } from "../../crops";
import { useListQuery, useScreen, useToday } from "../../hooks";
import { listCrops } from "../../search";
import { colors, PAGE_MARGIN } from "../../theme";
import { CropTable } from "./crop-table";
import { PlantPanel } from "./plant-panel";

/** Rows to show before "Show all", so that the panel stays beside the list. */
const FIRST_ROWS = { phone: 30, tablet: 30, computer: 11 };

/** The guide on tablets and computers: the months, a list, and one plant. */
export function Calendar() {
  const allCrops = useCrops();
  const today = useToday();
  const screen = useScreen();
  const isComputer = screen === "computer";
  const list = useListQuery();
  const { query } = list;
  const address = useSearchParams()[0].toString();
  const search = address && `?${address}`;

  const month = list.month ?? today.getMonth();
  const isSearch = query.text.trim() !== "";
  const { crops, isExact } = listCrops(
    isSearch ? allCrops : allCrops.filter((crop) => crop.openMonths[month]),
    query,
    month,
  );

  const plantId = useMatch("/plant/:plantId")?.params.plantId;
  const selected = plantId ? findCrop(allCrops, plantId) : crops[0];

  const shown = list.showsAll ? crops : crops.slice(0, FIRST_ROWS[screen]);
  const listProps = { crops: shown, month, today, selected, search };

  return (
    <>
      <title>
        {plantId ? `${selected?.name ?? plantId} | Plants` : "Plants"}
      </title>
      <WideHeader>
        <Box
          sx={{
            pb: { sm: "14px", md: "24px" },
            display: "grid",
            gridTemplateColumns: {
              sm: "auto minmax(0, 390px)",
              md: "minmax(0, 460px) minmax(0, 700px)",
            },
            gridTemplateAreas: {
              sm: `"title text" "chart chart"`,
              md: `"title chart" "text chart"`,
            },
            gridTemplateRows: { md: "1fr auto" },
            justifyContent: "space-between",
            alignItems: "end",
            gap: { sm: "14px 32px", md: "14px 56px" },
          }}
        >
          <Typography
            variant="h1"
            sx={{
              gridArea: "title",
              fontSize: { sm: "3.75rem", md: "clamp(4rem, 5.8vw, 5.25rem)" },
              letterSpacing: "-0.015em",
              whiteSpace: "nowrap",
            }}
          >
            {MONTHS[month]}
          </Typography>
          <Typography
            role="status"
            sx={{
              gridArea: "text",
              fontSize: { sm: "1.0625rem", md: "1.1875rem" },
              lineHeight: { sm: "1.5rem", md: "1.6875rem" },
              color: colors.cream,
            }}
          >
            {describeMonth(allCrops, month, today)}
          </Typography>
          <Box sx={{ gridArea: "chart" }}>
            <MonthChart
              counts={countByMonth(allCrops)}
              currentMonth={today.getMonth()}
              selected={month}
              onPick={(picked) =>
                list.update({
                  month:
                    picked === today.getMonth()
                      ? ""
                      : MONTHS[picked].slice(0, 3).toLowerCase(),
                })
              }
            />
          </Box>
        </Box>
      </WideHeader>

      <Content
        as="main"
        sx={{
          flex: 1,
          width: "100%",
          px: { sm: 0, md: PAGE_MARGIN },
          display: "grid",
          gridTemplateColumns: {
            sm: "372px minmax(0, 1fr)",
            md: "minmax(0, 1fr) minmax(0, 408px)",
          },
          gridTemplateAreas: {
            sm: `"controls panel" "list panel"`,
            md: `"controls controls" "list panel"`,
          },
          gridTemplateRows: "auto 1fr",
          columnGap: { md: "24px" },
          rowGap: { md: "16px" },
          py: { md: "22px" },
        }}
      >
        <Box
          sx={{
            gridArea: "controls",
            display: "flex",
            flexDirection: { sm: "column", md: "row" },
            alignItems: { md: "center" },
            gap: "10px",
            p: { sm: "18px 20px 0 28px", md: 0 },
            borderBottom: { sm: `1px solid ${colors.lineStrong}`, md: 0 },
          }}
        >
          <Box sx={{ flex: { md: "0 1 340px" } }}>
            <SearchField list={list} />
          </Box>
          <FilterChips list={list} hidden={["soon"]} />
          <Box sx={{ ml: { md: "auto" } }}>
            <CountAndSort list={list} count={crops.length} isExact={isExact} />
          </Box>
        </Box>

        <Box
          component="section"
          aria-label="Plants"
          sx={{ gridArea: "list", p: { sm: "0 20px 20px 28px", md: 0 } }}
        >
          {crops.length === 0 ? (
            <EmptyList
              text={query.text}
              title={`Nothing to sow in ${MONTHS[month]} fits that`}
              help="Try another month or fewer filters."
              resetLabel="Clear search and filters"
              onReset={() => list.update({ search: "", filter: "", until: "" })}
            />
          ) : isComputer ? (
            <CropTable {...listProps} />
          ) : (
            <CropList {...listProps} preventScrollReset />
          )}
          {shown.length < crops.length && (
            <Button
              variant="outlined"
              onClick={() => list.update({ show: "all" })}
              sx={{
                display: "flex",
                width: { sm: "100%", md: "auto" },
                m: { sm: "8px 0 0", md: "16px auto 0" },
              }}
            >
              Show all {crops.length}
            </Button>
          )}
        </Box>

        {(selected || plantId) && (
          <Box
            component="section"
            aria-label="Selected plant"
            sx={{
              gridArea: "panel",
              alignSelf: { md: "start" },
              position: { md: "sticky" },
              top: { md: 16 },
              bgcolor: "background.paper",
              borderLeft: { sm: `1px solid ${colors.lineStrong}`, md: 0 },
              borderRadius: { md: "16px" },
            }}
          >
            <PlantPanel
              key={selected?.title}
              crop={selected}
              name={plantId}
              month={month}
              today={today}
              search={search}
            />
          </Box>
        )}
      </Content>
    </>
  );
}
