/*****************
 * Name: Noa Levi
 * ID: 111222333
 * Assignment: ex5
 *****************/
#include <stdio.h>
#include <string.h>

#define MAX_LEN 50
#define DECK_SIZE 52

typedef enum {
	RED,
	GREEN
} Color;

/* Reads a line and strips the newline */
void readLine(char buffer[], int bufferSize);
/* Returns the half of the deck */
int halfDeck(int deckSize);

int main(void) {
	char name[MAX_LEN];
	Color color = RED;
	int deckSize = DECK_SIZE;
	readLine(name, MAX_LEN);
	if (strlen(name) == 0) {
		return 1;
	}
	switch (color) {
		case RED:
			printf("%d\n", halfDeck(deckSize));
			break;
		default:
			break;
	}
	printf("%c\n", 'a');
	return 0;
}

/* Reads a line and strips the newline */
void readLine(char buffer[], int bufferSize) {
	if (fgets(buffer, bufferSize, stdin) == NULL) {
		return;
	}
	buffer[strcspn(buffer, "\n")] = '\0';
}

/* Returns the half of the deck */
int halfDeck(int deckSize) {
	return deckSize / 2;
}
