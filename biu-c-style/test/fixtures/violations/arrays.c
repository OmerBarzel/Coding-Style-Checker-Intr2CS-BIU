/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

#define SIZE 10
#define ROWS 3

/* Sums the first valuesSize cells */
int sumArray(int values[], int valuesSize);
/* Prints a matrix */
void printMatrix(int matrix[][SIZE], int rows);
/* Fills the array using the macro directly */
void fillArray(int values[]);
/* Uses a local array */
void localArray(void);

int main(void)
{
    int good[SIZE];
    int bad[20]; //>> 3.0.6
    int count = 5;
    int variable[count]; //>> 3.0.6
    int expression[SIZE * 2]; //>> 3.0.6
    int table[ROWS][SIZE];
    int mixed[ROWS][4]; //>> 3.0.6
    int initialized[] = {1, 2, 3};
    char text[SIZE] = "abc";
    printf("%d %d %s\n", sumArray(good, SIZE), initialized[0], text);
    printMatrix(table, ROWS);
    fillArray(bad);
    localArray();
    return variable[0] + expression[0] + mixed[0][0];
}

int sumArray(int values[], int valuesSize)
{
    int total = 0;
    for (int i = 0; i < valuesSize; i++)
    {
        total += values[i];
    }
    return total;
}

void printMatrix(int matrix[][SIZE], int rows)
{
    for (int i = 0; i < rows; i++)
    {
        for (int j = 0; j < SIZE; j++) //>> 4.0.3
        {
            printf("%d ", matrix[i][j]);
        }
    }
}

void fillArray(int values[])
{
    for (int i = 0; i < SIZE; i++) //>> 4.0.3
    {
        values[i] = i;
    }
}

void localArray(void)
{
    int local[SIZE];
    for (int i = 0; i < SIZE; i++)
    {
        local[i] = i;
    }
}
